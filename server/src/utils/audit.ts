import prisma from './prisma';

export const createAuditLog = async (
  userId: string,
  action: string,
  entity: string,
  entityId?: string,
  details?: object
) => {
  try {
    await prisma.auditLog.create({
      data: {
        userId,
        action,
        entity,
        entityId,
        details: details ? JSON.parse(JSON.stringify(details)) : undefined,
      },
    });
  } catch (error) {
    console.error('Audit log error:', error);
  }
};
