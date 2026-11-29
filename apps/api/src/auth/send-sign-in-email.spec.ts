import { createElement } from 'react';
import { sendEmail } from '../email/resend';
import { triggerEmail } from '../email/trigger-email';
import { sendSignInEmail } from './send-sign-in-email';

jest.mock('../email/resend', () => ({ sendEmail: jest.fn() }));
jest.mock('../email/trigger-email', () => ({ triggerEmail: jest.fn() }));

const message = {
  to: 'member@example.invalid',
  subject: 'Sign in',
  react: createElement('p', null, 'Sign in'),
};

describe('sign-in email delivery', () => {
  const originalEnv = process.env.VERCEL_ENV;
  afterEach(() => {
    if (originalEnv === undefined) delete process.env.VERCEL_ENV;
    else process.env.VERCEL_ENV = originalEnv;
    jest.resetAllMocks();
  });

  it('sends a preview sign-in email to the intended recipient through Resend', async () => {
    process.env.VERCEL_ENV = 'preview';
    await sendSignInEmail(message);
    expect(sendEmail).toHaveBeenCalledWith(message);
    expect(triggerEmail).not.toHaveBeenCalled();
  });

  it('propagates delivery failures without queueing a duplicate', async () => {
    process.env.VERCEL_ENV = 'preview';
    jest.mocked(sendEmail).mockRejectedValueOnce(new Error('Resend unavailable'));
    await expect(sendSignInEmail(message)).rejects.toThrow('Resend unavailable');
    expect(triggerEmail).not.toHaveBeenCalled();
  });

  it.each(['production', 'development', undefined])('uses the existing queue in %s', async (env) => {
    if (env === undefined) delete process.env.VERCEL_ENV;
    else process.env.VERCEL_ENV = env;
    await sendSignInEmail(message);
    expect(triggerEmail).toHaveBeenCalledWith(message);
    expect(sendEmail).not.toHaveBeenCalled();
  });
});
