import type { ReactElement } from 'react';
import { sendEmail } from '../email/resend';
import { triggerEmail } from '../email/trigger-email';

export async function sendSignInEmail(message: {
  to: string;
  subject: string;
  react: ReactElement;
}): Promise<void> {
  if (process.env.VERCEL_ENV === 'preview') {
    await sendEmail(message);
    return;
  }
  await triggerEmail(message);
}
