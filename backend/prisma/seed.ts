import { PrismaClient, Role, StorageType, CabinetStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  // Create organization
  const organization = await prisma.organization.upsert({
    where: { slug: 'general-hospital' },
    update: {},
    create: {
      name: 'General Hospital',
      slug: 'general-hospital',
      isActive: true,
    },
  });

  const adminPassword = await bcrypt.hash('Admin@123456', 10);
  const pharmacistPassword = await bcrypt.hash('Pharma@123456', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@hospital.com' },
    update: {
      organizationId: organization.id,
    },
    create: {
      email: 'admin@hospital.com',
      password: adminPassword,
      name: 'System Administrator',
      role: Role.ADMIN,
      organizationId: organization.id,
    },
  });

  const pharmacist = await prisma.user.upsert({
    where: { email: 'pharmacist@hospital.com' },
    update: {
      organizationId: organization.id,
    },
    create: {
      email: 'pharmacist@hospital.com',
      password: pharmacistPassword,
      name: 'Head Pharmacist',
      role: Role.PHARMACIST,
      organizationId: organization.id,
    },
  });

  const cabinetsData = [
    {
      name: 'Cabinet A1',
      location: 'Ward A',
      description: 'Room Temp storage (15-25°C)',
      storageType: StorageType.ROOM_TEMP,
      tempMin: 15,
      tempMax: 25,
      humidityMin: 30,
      humidityMax: 70,
      deviceId: 'DEVICE-A1',
      organizationId: organization.id,
    },
    {
      name: 'Cabinet A2',
      location: 'Ward A',
      description: 'Refrigerated (2-8°C)',
      storageType: StorageType.REFRIGERATED,
      tempMin: 2,
      tempMax: 8,
      humidityMin: 30,
      humidityMax: 70,
      deviceId: 'DEVICE-A2',
      organizationId: organization.id,
    },
    {
      name: 'Cabinet B1',
      location: 'Ward B',
      description: 'Room Temp (15-25°C)',
      storageType: StorageType.ROOM_TEMP,
      tempMin: 15,
      tempMax: 25,
      humidityMin: 30,
      humidityMax: 70,
      deviceId: 'DEVICE-B1',
      organizationId: organization.id,
    },
    {
      name: 'Cabinet B2',
      location: 'Ward B',
      description: 'Refrigerated (2-8°C)',
      storageType: StorageType.REFRIGERATED,
      tempMin: 2,
      tempMax: 8,
      humidityMin: 30,
      humidityMax: 70,
      deviceId: 'DEVICE-B2',
      organizationId: organization.id,
    },
    {
      name: 'Freezer-1',
      location: 'Pharmacy',
      description: 'Frozen (-25 to -15°C)',
      storageType: StorageType.FROZEN,
      tempMin: -25,
      tempMax: -15,
      humidityMin: 30,
      humidityMax: 70,
      deviceId: 'DEVICE-F1',
      organizationId: organization.id,
    },
  ];

  for (const data of cabinetsData) {
    await prisma.cabinet.upsert({
      where: { deviceId: data.deviceId },
      update: {
        organizationId: organization.id,
      },
      create: data,
    });
  }

  console.log('Seed completed.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
