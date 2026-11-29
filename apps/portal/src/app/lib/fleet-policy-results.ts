import { APP_AWS_ORG_ASSETS_BUCKET, s3Client, getSignedUrl } from '@/utils/s3';
import { GetObjectCommand } from '@aws-sdk/client-s3';
import { db } from '@db/server';

export async function getFleetPolicyResults({
  organizationId,
  userId,
}: {
  organizationId: string;
  userId: string;
}) {
  const results = await db.fleetPolicyResult.findMany({
    where: { organizationId, userId },
    orderBy: { createdAt: 'desc' },
  });

  if (!s3Client || !APP_AWS_ORG_ASSETS_BUCKET) {
    return results;
  }

  return Promise.all(
    results.map(async (result) => {
      const signedAttachments = await Promise.all(
        result.attachments.map(async (key) => {
          try {
            const command = new GetObjectCommand({
              Bucket: APP_AWS_ORG_ASSETS_BUCKET,
              Key: key,
            });
            return await getSignedUrl(s3Client, command, { expiresIn: 3600 });
          } catch {
            return key;
          }
        }),
      );

      return {
        ...result,
        attachments: signedAttachments,
      };
    }),
  );
}
