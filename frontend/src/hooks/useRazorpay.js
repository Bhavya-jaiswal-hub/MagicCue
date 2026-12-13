import { useCallback, useState } from 'react';
import * as paymentApi from '../api/payment.api.js';

const RAZORPAY_CHECKOUT_URL = 'https://checkout.razorpay.com/v1/checkout.js';

let checkoutScriptPromise = null;

const loadRazorpayScript = () => {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Razorpay Checkout requires a browser environment.'));
  }

  if (window.Razorpay) {
    return Promise.resolve(true);
  }

  if (!checkoutScriptPromise) {
    checkoutScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = RAZORPAY_CHECKOUT_URL;
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => {
        checkoutScriptPromise = null;
        reject(new Error('Failed to load Razorpay Checkout SDK.'));
      };
      document.body.appendChild(script);
    });
  }

  return checkoutScriptPromise;
};

/**
 * Dynamically load Razorpay Checkout and orchestrate order creation + server-side verification.
 */
export default function useRazorpay() {
  const [stage, setStage] = useState('idle'); // 'idle' | 'creating' | 'checkout' | 'verifying'

  const startCheckout = useCallback(async ({ plan, user, onSuccess, onCancel, onError }) => {
    if (!plan?._id) return;

    try {
      setStage('creating');
      const [orderData] = await Promise.all([
        paymentApi.createOrder(plan._id),
        loadRazorpayScript(),
      ]);

      const key = import.meta.env.VITE_RAZORPAY_KEY_ID || orderData.keyId;
      if (!key) {
        throw new Error('Razorpay public key is not configured.');
      }

      setStage('checkout');

      const razorpay = new window.Razorpay({
        key,
        amount: orderData.amount,
        currency: orderData.currency || 'INR',
        name: 'MagicCue',
        description: `${plan.name} (${plan.billingCycle})`,
        order_id: orderData.orderId,
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
        },
        theme: {
          color: '#7957FF',
        },
        modal: {
          ondismiss: () => {
            setStage('idle');
            onCancel?.('Payment cancelled. No charges were made.');
          },
        },
        handler: async (response) => {
          setStage('verifying');
          try {
            const verified = await paymentApi.verifyPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            setStage('idle');
            onSuccess?.(verified, plan);
          } catch (verifyErr) {
            setStage('idle');
            onError?.(verifyErr);
          }
        },
      });

      razorpay.on('payment.failed', (failureResp) => {
        setStage('idle');
        const msg = failureResp?.error?.description || 'Payment failed. Please try another method.';
        onError?.({ message: msg });
      });

      razorpay.open();
    } catch (err) {
      setStage('idle');
      onError?.(err);
    }
  }, []);

  return {
    stage,
    isBusy: stage !== 'idle',
    startCheckout,
  };
}
