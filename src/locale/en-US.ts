import localeMessageBox from '@/components/message-box/locale/en-US';
import localeUserCard from '@/components/user-dropdown/locale/en-US';

import localeWorkplace from '@/views/daily-management/dashboard/workplace/locale/en-US';
/** simple */

import locale401 from '@/views/exception/401/locale/en-US';
import locale403 from '@/views/exception/403/locale/en-US';
import locale404 from '@/views/exception/404/locale/en-US';
import locale500 from '@/views/exception/500/locale/en-US';

import localeUserSetting from '@/views/personal/setting/locale/en-US';
/** simple end */
import localeSettings from './en-US/settings';
import localeTenantSetting from './en-US/tenant-setting';
import localeRouter from './en-US/router';

export default {
  // Auth shell platform chrome: i18n here; tenant brand content stays in appearance.content
  'authPage.connectionSecure': 'Secure connection',
  'authPage.subtitleDefault': 'Unified Identity Platform',
  'authPage.subtitlePortal': 'Secure auth · controlled access · one pass',
  'authPage.benefitGovernanceTitle': 'Centralized identity governance',
  'authPage.benefitGovernanceDesc': 'Accounts, credentials and sessions in one place',
  'authPage.benefitIdentityTitle': 'Multi-identity orchestration',
  'authPage.benefitIdentityDesc': 'Password, social and MFA combined by policy',
  'authPage.benefitProtocolTitle': 'Standard protocols',
  'authPage.benefitProtocolDesc': 'OAuth 2.0 / OIDC authorization flows',
  'authPage.identityFooter': 'Encrypted transport · audited',
  'authPage.securityNoticeFallback': 'Verify the browser address and never share verification codes.',
  'authPage.helpFallback': 'Help & Support',
  'authPage.copyrightFallback': 'Secure authentication',
  'authPage.privacyPolicy': 'Privacy Policy',
  'authPage.privacyShort': 'Privacy',
  'authPage.terms': 'Terms of Service',
  'mfa.title': 'Sensitive Operation Verification',
  'mfa.webauthnTip': 'Click the button and complete Passkey/security-key verification',
  'mfa.webauthnVerify': 'Verify with Passkey',
  'mfa.confirm': 'Verify',
  'mfa.cancel': 'Cancel',
  'mfa.close': 'Close',
  'mfa.retryCreate': 'Restart',
  'mfa.summaryLabel': 'Operation',
  'mfa.methodTotp': 'Authenticator',
  'mfa.methodSms': 'SMS Code',
  'mfa.methodWebauthn': 'Passkey',
  'mfa.totpTip': 'This sensitive operation requires re-verification: enter the 6-digit code from your authenticator',
  'mfa.smsTip': 'This sensitive operation requires re-verification: the code has been sent to your phone',
  'mfa.webauthnMethodTip': 'Click the button and follow the browser prompt to verify with your Passkey.',
  'mfa.codeRequired': 'Enter the 6-digit code',
  'mfa.codeInvalid': 'Incorrect code, please retry',
  'mfa.codeInvalidWithAttempts': 'Incorrect code, {remaining} attempts remaining',
  'mfa.verifyFailed': 'Verification failed, please retry',
  'mfa.webauthnFailed': 'Passkey verification was not completed. Please try again.',
  'mfa.expiresIn': 'Challenge expires in {seconds}s',
  'mfa.challengeExpired': 'Challenge expired, please restart',
  'mfa.resend': 'Resend code',
  'mfa.resendAfter': 'Resend available in {seconds}s',
  'mfa.createFailed': 'Failed to create the verification challenge, please retry later',
  'mfa.acrUnavailable': 'Your current sign-in session cannot meet the assurance required by this operation. Sign in again and retry.',
  'mfa.rateLimited': 'Too many attempts, please retry later',
  'mfa.smsUnavailable': 'Failed to send the SMS code, use your authenticator or retry later',
  'mfa.executing': 'Verified, executing the operation…',
  'mfa.conflictTitle': 'Operation already executed or verification expired',
  'mfa.conflictText': 'The operation may have been executed or the verification has expired, please refresh and retry',
  'mfa.failedTitle': 'Operation failed',
  'mfa.failedHint': 'Restarting requires another verification',
  'mfa.businessFailed': 'Business action failed. Please try again later.',
  'mfa.expiredTitle': 'Verification expired',
  'mfa.expiredText': 'The challenge expired or too many attempts were made, please restart the verification',
  'mfa.bindingTip': 'No authenticator bound yet. Complete the quick binding below (no page redirect)',
  'mfa.bindingGenerate': 'Generate binding QR code',
  'mfa.bindingGenerateFailed': 'Failed to generate binding material, please retry later',
  'mfa.bindingQrAlt': 'TOTP binding QR code',
  'mfa.bindingManualLink': 'Cannot scan? Open the secret link',
  // 0013 knowledge step (in-challenge password re-verification)
  'mfa.knowledgeTip': 'To protect this action, please enter your login password again to confirm it is you',
  'mfa.passwordPlaceholder': 'Enter your login password',
  'mfa.passwordRequired': 'Please enter your login password',
  'mfa.passwordInvalid': 'Incorrect password, please try again',
  'mfa.passwordInvalidWithAttempts': 'Incorrect password, {remaining} attempts remaining',
  'mfa.bindingHint': 'Verification of this operation continues after binding',
  'mfa.bindingConfirm': 'Confirm binding',
  'mfa.bindingSuccess': 'Authenticator bound successfully',
  'mfa.bindingFailed': 'Binding failed, check the code and retry',
  'mfa.passkeyBindingTip': 'This operation requires Passkey verification. Register a Passkey below (no page redirect)',
  'mfa.passkeyBindingHint':
    'Click "Register Passkey" and follow the browser prompt; verification of this operation continues after registration',
  'mfa.passkeyBindingConfirm': 'Register Passkey',
  'mfa.passkeyBindingSuccess': 'Passkey registered successfully',
  'mfa.passkeyBindingFailed': 'Passkey registration failed, please retry later',
  'mfa.passkeyUnsupported': 'This browser does not support Passkeys. Switch browser or device and retry',
  'mfa.passkeyDefaultName': 'Passkey',
  'menu.home': 'Home',
  'menu.list': 'List',
  'menu.result': 'Result',
  'menu.exception': 'Exception',
  'menu.form': 'Form',
  'menu.personal': 'User Center',
  'navbar.docs': 'Docs',
  'application.introspection.callerTrusted': 'Trusted introspection caller',
  'application.introspection.exposable': 'Allow trusted callers to introspect this application',
  'application.introspection.confirm': 'Confirm introspection scope change?',
  'application.introspection.confirmContent':
    'The change takes effect on runtime introspection immediately and bumps the protocol profile version.',
  'application.introspection.saved': 'Introspection scope saved.',
  'navbar.action.locale': 'Switch to English',
  'tabBar.refresh': 'Refresh',
  'tabBar.closeOthers': 'Close Others',
  'tabBar.closeLeft': 'Close Left',
  'tabBar.closeRight': 'Close Right',
  'tabBar.closeAll': 'Close All',
  ...localeSettings,
  ...localeTenantSetting,
  ...localeMessageBox,
  ...localeUserCard,
  ...localeWorkplace,
  /** simple */
  ...locale401,
  ...locale403,
  ...locale404,
  ...locale500,
  ...localeUserSetting,
  /** simple end */
  ...localeRouter,
};
