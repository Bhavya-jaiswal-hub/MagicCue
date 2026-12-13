// Deterministic test environment variables set before importing env.js or app.js.
// Never reads or modifies backend/.env or frontend/.env.
process.env.NODE_ENV = 'test';
process.env.PORT = '5001';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/magiccue_test';
process.env.JWT_SECRET = 'test_jwt_secret_key_with_at_least_32_characters_for_hs256';
process.env.JWT_EXPIRES_IN = '7d';
process.env.GOOGLE_CLIENT_ID = 'test-google-client-id.apps.googleusercontent.com';
process.env.ADMIN_EMAILS = 'admin@magiccue.test';
process.env.CLOUDINARY_CLOUD_NAME = 'test-cloud';
process.env.CLOUDINARY_API_KEY = 'test-cloudinary-key';
process.env.CLOUDINARY_API_SECRET = 'test-cloudinary-secret';
process.env.CLEARBACKDROP_API_URL = 'https://clearbackdrop.com/api/v1/remove-background';
process.env.CLEARBACKDROP_API_KEY = 'test-clearbackdrop-key';
process.env.RAZORPAY_KEY_ID = 'rzp_test_magiccue123';
process.env.RAZORPAY_KEY_SECRET = 'test_razorpay_key_secret_12345';
process.env.RAZORPAY_WEBHOOK_SECRET = 'test_razorpay_webhook_secret_12345';
