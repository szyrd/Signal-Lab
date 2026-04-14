import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const SCENARIO_TYPES = ['system_error', 'high_load', 'slow_query', 'payment_failed'];

async function main() {
  console.log('Seeding scenario run history...');

  for (let i = 0; i < 20; i++) {
    const type = SCENARIO_TYPES[Math.floor(Math.random() * SCENARIO_TYPES.length)];
    const hasError = type === 'system_error' || Math.random() < 0.1;

    await prisma.scenarioRun.create({
      data: {
        scenarioType: type,
        status: hasError ? 'error' : 'success',
        durationMs: Math.floor(Math.random() * 3000) + 50,
        metadata: { seeded: true },
        errorMessage: hasError ? `Simulated ${type} error` : null,
        createdAt: new Date(Date.now() - Math.random() * 3_600_000),
      },
    });
  }

  console.log('Seeded 20 scenario runs.');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
