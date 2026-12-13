import mongoose from 'mongoose';
import './../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import Plan from '../models/Plan.js';

const DEFAULT_PLANS = [
  {
    code: 'free',
    name: 'Free',
    priceAmount: 0,
    currency: 'INR',
    billingCycle: 'free',
    quotas: {
      monthlyAiCredits: 10,
      monthlyStandardOps: 50,
      maxUploadSizeBytes: 10 * 1024 * 1024, // 10 MB
      maxProjects: 10,
      maxStorageBytes: 500 * 1024 * 1024, // 500 MB
    },
    features: [
      '10 AI background removals / month',
      '50 standard transforms / month',
      'Up to 10 MB per upload',
      '500 MB cloud project storage',
    ],
    isActive: true,
  },
  {
    code: 'pro_monthly',
    name: 'Pro',
    priceAmount: 49900, // INR 499.00 in paise (configurable in MongoDB)
    currency: 'INR',
    billingCycle: 'monthly',
    quotas: {
      monthlyAiCredits: 150,
      monthlyStandardOps: 1000,
      maxUploadSizeBytes: 25 * 1024 * 1024, // 25 MB
      maxProjects: 200,
      maxStorageBytes: 25 * 1024 * 1024 * 1024, // 25 GB
    },
    features: [
      '150 AI background removals / month',
      '1,000 standard transforms / month',
      'Up to 25 MB per upload',
      '25 GB cloud project storage',
    ],
    isActive: true,
  },
  {
    code: 'pro_yearly',
    name: 'Pro (Yearly)',
    priceAmount: 479000, // INR 4,790.00 in paise (configurable in MongoDB)
    currency: 'INR',
    billingCycle: 'yearly',
    quotas: {
      monthlyAiCredits: 150,
      monthlyStandardOps: 1000,
      maxUploadSizeBytes: 25 * 1024 * 1024,
      maxProjects: 200,
      maxStorageBytes: 25 * 1024 * 1024 * 1024,
    },
    features: [
      '150 AI background removals / month',
      '1,000 standard transforms / month',
      'Up to 25 MB per upload',
      '25 GB cloud project storage',
    ],
    isActive: true,
  },
  {
    code: 'business_monthly',
    name: 'Business',
    priceAmount: 149900, // INR 1,499.00 in paise (configurable in MongoDB)
    currency: 'INR',
    billingCycle: 'monthly',
    quotas: {
      monthlyAiCredits: 600,
      monthlyStandardOps: 5000,
      maxUploadSizeBytes: 50 * 1024 * 1024, // 50 MB
      maxProjects: 1000,
      maxStorageBytes: 100 * 1024 * 1024 * 1024, // 100 GB
    },
    features: [
      '600 AI background removals / month',
      '5,000 standard transforms / month',
      'Up to 50 MB per upload',
      '100 GB cloud project storage',
    ],
    isActive: true,
  },
  {
    code: 'business_yearly',
    name: 'Business (Yearly)',
    priceAmount: 1439000, // INR 14,390.00 in paise (configurable in MongoDB)
    currency: 'INR',
    billingCycle: 'yearly',
    quotas: {
      monthlyAiCredits: 600,
      monthlyStandardOps: 5000,
      maxUploadSizeBytes: 50 * 1024 * 1024,
      maxProjects: 1000,
      maxStorageBytes: 100 * 1024 * 1024 * 1024,
    },
    features: [
      '600 AI background removals / month',
      '5,000 standard transforms / month',
      'Up to 50 MB per upload',
      '100 GB cloud project storage',
    ],
    isActive: true,
  },
];

async function seedPlans() {
  await connectDB();

  let insertedCount = 0;
  let existingCount = 0;

  for (const plan of DEFAULT_PLANS) {
    const result = await Plan.updateOne(
      { code: plan.code },
      { $setOnInsert: plan },
      { upsert: true }
    );

    if (result.upsertedCount > 0) {
      insertedCount += 1;
    } else {
      existingCount += 1;
    }
  }

  console.log(
    `[SeedPlans] Complete. Inserted: ${insertedCount}, Already existing: ${existingCount}`
  );
}

seedPlans()
  .catch((err) => {
    console.error('[SeedPlans] Failed:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await disconnectDB();
    }
  });
