import { NextResponse } from 'next/server';
import nodeCrypto from 'crypto';
import { getMyposConfig } from '@/lib/payments/mypos-config';
import { signMyposData, verifyMyposSignature, getMyposCheckoutUrl } from '@/lib/payments/mypos-client';
import { verifyAdminRequest } from '@/lib/auth-admin';

export async function GET(request: Request) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) return auth.response;
  const origin = request.headers.get('origin') || request.headers.get('referer');
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  const proto = request.headers.get('x-forwarded-proto') || 'https';
  const detectedUrl = origin || (host ? `${proto}://${host}` : 'unknown');

  const config = getMyposConfig();

  if (!config) {
    return NextResponse.json({
      status: 'error',
      message: 'myPOS is NOT configured. One or more required environment variables are missing.',
      envCheck: {
        MYPOS_CLIENT_NUMBER: !!process.env.MYPOS_CLIENT_NUMBER,
        MYPOS_STORE_ID: !!process.env.MYPOS_STORE_ID,
        MYPOS_KEY_INDEX: !!process.env.MYPOS_KEY_INDEX,
        MYPOS_ENVIRONMENT: process.env.MYPOS_ENVIRONMENT || 'production (default)',
        MYPOS_CURRENCY: process.env.MYPOS_CURRENCY || 'EUR (default)',
        MYPOS_PRIVATE_KEY: !!process.env.MYPOS_PRIVATE_KEY,
        MYPOS_PUBLIC_CERTIFICATE: !!process.env.MYPOS_PUBLIC_CERTIFICATE,
      },
      detectedRequestUrl: detectedUrl,
    }, { status: 500 });
  }

  // Test RSA signing
  let signSuccess = false;
  let signError: string | null = null;
  let testSignature = '';

  const testPayload = {
    IPCmethod: 'IPCPurchase',
    IPCVersion: '1.4',
    IPCLanguage: 'BG',
    SID: config.storeId,
    WalletNumber: config.clientNumber,
    KeyIndex: config.keyIndex,
    Currency: config.currency,
    Amount: '10.00',
    OrderID: 'test-diagnostic-001',
  };

  try {
    testSignature = signMyposData(testPayload, config.privateKey);
    signSuccess = testSignature.length > 50;
  } catch (err) {
    signError = err instanceof Error ? err.message : String(err);
  }

  // Test certificate parsing
  let certValid = false;
  let certError: string | null = null;

  if (config.publicCertificate) {
    try {
      const cryptoKey = nodeCrypto.createPublicKey(config.publicCertificate);
      certValid = !!cryptoKey;
    } catch (err) {
      certError = err instanceof Error ? err.message : String(err);
    }
  }

  return NextResponse.json({
    status: 'ok',
    message: 'myPOS Configuration Diagnostic Check',
    diagnostics: {
      environment: config.environment,
      checkoutUrl: getMyposCheckoutUrl(config.environment),
      storeId: config.storeId,
      clientNumber: config.clientNumber,
      keyIndex: config.keyIndex,
      currency: config.currency,
      privateKeyConfigured: !!config.privateKey,
      privateKeyLength: config.privateKey.length,
      publicCertConfigured: !!config.publicCertificate,
      publicCertLength: config.publicCertificate?.length || 0,
      merchantKeySigning: signSuccess ? 'PASSED (Valid RSA Key)' : `FAILED: ${signError}`,
      myposCertificateValidation: config.publicCertificate ? (certValid ? 'PASSED (Valid Certificate)' : `FAILED: ${certError}`) : 'NOT PROVIDED',
      detectedBaseUrl: detectedUrl,
      expectedNotifyWebhook: `${detectedUrl}/api/webhooks/mypos`,
      expectedSuccessReturn: `${detectedUrl}/checkout/success?session_id=...`,
      expectedCancelReturn: `${detectedUrl}/checkout?payment=cancelled`,
    },
    sampleSignedPayload: {
      ...testPayload,
      Signature: testSignature ? `${testSignature.substring(0, 30)}...` : 'NONE',
    },
  });
}
