import { ImageOperation, Payment, Subscription, User } from '../models/index.js';
import AppError from '../utils/AppError.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const TOOL_METADATA = [
  { key: 'remove_bg', label: 'AI Background Removal' },
  { key: 'compress', label: 'Smart Compression' },
  { key: 'resize', label: 'Resize Image' },
  { key: 'filter', label: 'Image Filters' },
  { key: 'convert', label: 'Format Conversion' },
];

/**
 * Aggregate platform-wide KPIs and tool processing breakdown for the Admin dashboard.
 */
export const getPlatformMetrics = async () => {
  const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const [
    totalUsers,
    activePaidAgg,
    totalProcessedImages,
    failedOperations24h,
    totalOperations24h,
    revenueAgg,
    toolBreakdownAgg,
  ] = await Promise.all([
    User.countDocuments({}),
    Subscription.aggregate([
      {
        $match: {
          status: 'active',
          planCode: { $ne: 'free' },
        },
      },
      {
        $group: {
          _id: '$planCode',
          count: { $sum: 1 },
        },
      },
    ]),
    ImageOperation.countDocuments({ status: 'completed' }),
    ImageOperation.countDocuments({ status: 'failed', createdAt: { $gte: since24h } }),
    ImageOperation.countDocuments({ createdAt: { $gte: since24h } }),
    Payment.aggregate([
      { $match: { status: 'captured' } },
      { $group: { _id: null, totalPaise: { $sum: '$amount' } } },
    ]),
    ImageOperation.aggregate([{ $group: { _id: '$operationType', count: { $sum: 1 } } }]),
  ]);

  const paidByPlan = {};
  let activePaidSubscriptions = 0;
  for (const row of activePaidAgg) {
    paidByPlan[row._id] = row.count;
    activePaidSubscriptions += row.count;
  }

  const failureRate24h =
    totalOperations24h > 0
      ? Number(((failedOperations24h / totalOperations24h) * 100).toFixed(2))
      : 0;

  const totalRevenuePaise = revenueAgg[0]?.totalPaise ?? 0;
  const totalRevenueInr = Number((totalRevenuePaise / 100).toFixed(2));

  const toolCountMap = new Map(toolBreakdownAgg.map((row) => [row._id, row.count]));
  const totalToolOps = toolBreakdownAgg.reduce((sum, row) => sum + row.count, 0);

  const processingByTool = TOOL_METADATA.map((tool) => {
    const count = toolCountMap.get(tool.key) ?? 0;
    const percentage = totalToolOps > 0 ? Math.round((count / totalToolOps) * 100) : 0;
    return {
      operationType: tool.key,
      label: tool.label,
      count,
      percentage,
    };
  });

  return {
    totalUsers,
    activePaidSubscriptions,
    paidByPlan,
    totalProcessedImages,
    failedOperations24h,
    totalOperations24h,
    failureRate24h,
    totalRevenuePaise,
    totalRevenueInr,
    totalToolOperations: totalToolOps,
    processingByTool,
  };
};

/**
 * Paginated list of users with active plan name and completed image processing count.
 */
export const listUsers = async ({ search = '', status = '', page = 1, limit = 20 }) => {
  const filter = {};

  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: regex }, { email: regex }];
  }

  if (status && status !== 'all') {
    filter.status = status;
  }

  const skip = (page - 1) * limit;

  const [total, users] = await Promise.all([
    User.countDocuments(filter),
    User.find(filter)
      .select('-__v')
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
  ]);

  const userIds = users.map((u) => u._id);

  const [activeSubs, processedAgg] = userIds.length
    ? await Promise.all([
        Subscription.find({ userId: { $in: userIds }, status: 'active' })
          .populate('planId', 'code name billingCycle')
          .lean(),
        ImageOperation.aggregate([
          { $match: { userId: { $in: userIds }, status: 'completed' } },
          { $group: { _id: '$userId', count: { $sum: 1 } } },
        ]),
      ])
    : [[], []];

  const subByUserId = new Map();
  for (const sub of activeSubs) {
    subByUserId.set(String(sub.userId), sub);
  }

  const processedByUserId = new Map();
  for (const row of processedAgg) {
    processedByUserId.set(String(row._id), row.count);
  }

  const items = users.map((u) => {
    const uid = String(u._id);
    const sub = subByUserId.get(uid);
    const plan = sub?.planId && typeof sub.planId === 'object' ? sub.planId : null;

    return {
      _id: u._id,
      id: uid,
      name: u.name,
      email: u.email,
      avatarUrl: u.avatarUrl || null,
      role: u.role,
      status: u.status,
      planCode: plan?.code || sub?.planCode || 'free',
      planName: plan?.name || 'Free',
      processedImagesCount: processedByUserId.get(uid) ?? 0,
      lastLoginAt: u.lastLoginAt,
      createdAt: u.createdAt,
    };
  });

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return {
    items,
    total,
    page,
    limit,
    totalPages,
  };
};

/**
 * Suspend or reactivate a user account. Admins cannot suspend themselves.
 */
export const updateUserStatus = async ({ targetUserId, adminUserId, status }) => {
  if (String(targetUserId) === String(adminUserId)) {
    throw new AppError(
      'Administrators cannot suspend or modify their own account status',
      400,
      'SELF_SUSPENSION_FORBIDDEN'
    );
  }

  const user = await User.findById(targetUserId).select('-__v');
  if (!user) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  user.status = status;
  await user.save();

  return {
    _id: user._id,
    id: String(user._id),
    name: user.name,
    email: user.email,
    avatarUrl: user.avatarUrl || null,
    role: user.role,
    status: user.status,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
};

/**
 * Paginated list of failed ImageOperation records for error monitoring.
 */
export const listFailedOperations = async ({ provider = '', page = 1, limit = 20 }) => {
  const filter = { status: 'failed' };

  if (provider && provider !== 'all') {
    filter.provider = provider;
  }

  const skip = (page - 1) * limit;

  const [total, operations] = await Promise.all([
    ImageOperation.countDocuments(filter),
    ImageOperation.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .populate('userId', 'name email')
      .lean(),
  ]);

  const items = operations.map((op) => {
    const user = op.userId && typeof op.userId === 'object' ? op.userId : null;
    return {
      _id: op._id,
      id: String(op._id),
      userId: user?._id ? String(user._id) : op.userId ? String(op.userId) : null,
      userName: user?.name || 'Unknown User',
      userEmail: user?.email || null,
      operationType: op.operationType,
      provider: op.provider,
      errorCode: op.errorCode || 'PROCESSING_ERROR',
      errorMessage: op.errorMessage || 'Operation failed without error details.',
      processingTimeMs: op.processingTimeMs ?? null,
      createdAt: op.createdAt,
    };
  });

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return {
    items,
    total,
    page,
    limit,
    totalPages,
  };
};

/**
 * Paginated list of platform-wide Razorpay payment records.
 */
export const listPayments = async ({ status = '', page = 1, limit = 20 }) => {
  const filter = {};

  if (status && status !== 'all') {
    filter.status = status;
  }

  const skip = (page - 1) * limit;

  const [total, payments] = await Promise.all([
    Payment.countDocuments(filter),
    Payment.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .populate('userId', 'name email')
      .populate('planId', 'code name billingCycle')
      .lean(),
  ]);

  const items = payments.map((p) => {
    const user = p.userId && typeof p.userId === 'object' ? p.userId : null;
    const plan = p.planId && typeof p.planId === 'object' ? p.planId : null;

    return {
      _id: p._id,
      id: String(p._id),
      razorpayOrderId: p.razorpayOrderId,
      razorpayPaymentId: p.razorpayPaymentId || null,
      userId: user?._id ? String(user._id) : p.userId ? String(p.userId) : null,
      customerName: user?.name || 'Unknown User',
      customerEmail: user?.email || null,
      planCode: plan?.code || null,
      planName: plan?.name || 'Unknown Plan',
      billingCycle: plan?.billingCycle || null,
      amountPaise: p.amount,
      amountInr: Number((p.amount / 100).toFixed(2)),
      currency: p.currency || 'INR',
      status: p.status,
      failureReason: p.failureReason || null,
      verifiedAt: p.verifiedAt || null,
      createdAt: p.createdAt,
    };
  });

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return {
    items,
    total,
    page,
    limit,
    totalPages,
  };
};
