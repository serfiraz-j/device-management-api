const { z } = require('zod');

const family = z.enum(['ventilator', 'container']);
const writableFields = {
  name: z.string().min(3).max(100),
  serialNumber: z
    .string()
    .min(1)
    .regex(/^[A-Z0-9-]+$/),
  status: z.enum(['ACTIVE', 'INACTIVE', 'MAINTENANCE', 'DECOMMISSIONED']),
  battery: z.number().int().min(0).max(100).nullable(),
  lastSeen: z.iso.datetime({ offset: true }).nullable(),
  family: family.nullable(),
};

const createDeviceSchema = z.strictObject({
  name: z.string().min(3).max(100),

  serialNumber: z
    .string()
    .min(1)
    .regex(/^[A-Z0-9-]+$/),

  status: z.enum(['ACTIVE', 'INACTIVE', 'MAINTENANCE', 'DECOMMISSIONED']).default('INACTIVE'),

  battery: z.number().int().min(0).max(100).nullish(),

  lastSeen: z.iso.datetime({ offset: true }).nullish(),
  family: family.nullish(),
});

const updateDeviceSchema = z.strictObject({
  name: z.string().min(3).max(100),

  serialNumber: z
    .string()
    .min(1)
    .regex(/^[A-Z0-9-]+$/),

  status: z.enum(['ACTIVE', 'INACTIVE', 'MAINTENANCE', 'DECOMMISSIONED']),

  battery: z.number().int().min(0).max(100).nullable(),

  lastSeen: z.iso.datetime({ offset: true }).nullable(),
  family: family.nullable().optional(),
});

const patchDeviceSchema = z
  .strictObject({
    ...Object.fromEntries(
      Object.entries(writableFields).map(([name, schema]) => [name, schema.optional()]),
    ),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'En az bir alan gerekli' });

module.exports = { createDeviceSchema, updateDeviceSchema, patchDeviceSchema };

const integer = z.string().regex(/^\d+$/).transform(Number);
module.exports.listQuery = z.strictObject({
  serialNumber: writableFields.serialNumber.optional(),
  status: writableFields.status.optional(),
  family: family.optional(),
  search: z.string().trim().min(1).max(100).optional(),
  sort: z.enum(['id', 'lastSeen']).default('id'),
  limit: integer.pipe(z.number().int().min(1).max(200)).default(50),
  offset: integer.pipe(z.number().int().min(0).max(2147483647)).default(0),
});
