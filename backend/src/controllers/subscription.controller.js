import { Plan, Subscription } from '../models/index.js';
import asyncHandler from '../utils/asyncHandler.js';

/**
 * GET /api/v1/subscriptions/plans
 * Public endpoint returning active subscription plans configured in MongoDB.
 */
export const listActivePlans = asyncHandler(async (_req, res) => {
  const plans = await Plan.find({ isActive: true }).sort({ priceAmount: 1, code: 1 }).lean();

  res.status(200).json({
    success: true,
    data: {
      plans,
    },
  });
});

/**
 * GET /api/v1/subscriptions/current
 * Return the authenticated user's active subscription (falling back to Free plan if none).
 */
export const getCurrentSubscription = asyncHandler(async (req, res) => {
  let subscription = await Subscription.findOne({
    userId: req.user._id,
    status: 'active',
  })
    .populate('planId')
    .lean();

  if (!subscription) {
    const freePlan = await Plan.findOne({ code: 'free', isActive: true }).lean();
    if (freePlan) {
      subscription = await Subscription.create({
        userId: req.user._id,
        planId: freePlan._id,
        planCode: freePlan.code,
        status: 'active',
        currentPeriodStart: new Date(),
        currentPeriodEnd: null,
      });
      subscription = await Subscription.findById(subscription._id).populate('planId').lean();
    }
  }

  const plan = subscription?.planId || null;

  res.status(200).json({
    success: true,
    data: {
      subscription: subscription
        ? {
            id: subscription._id.toString(),
            planId: plan?._id?.toString() || subscription.planId?.toString(),
            planCode: subscription.planCode,
            planName: plan?.name || subscription.planCode,
            billingCycle: plan?.billingCycle || 'free',
            status: subscription.status,
            currentPeriodStart: subscription.currentPeriodStart,
            currentPeriodEnd: subscription.currentPeriodEnd,
            quotas: plan?.quotas || null,
          }
        : null,
    },
  });
});
