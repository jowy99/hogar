import type { DB } from './app.ts';

const accounts = [
  { id: 'a1a1a1a1-0000-0000-0000-000000000001', displayName: 'Ana', isMinor: false },
  { id: 'b1b1b1b1-0000-0000-0000-000000000002', displayName: 'Bruno', isMinor: false },
  { id: 'e1e1e1e1-0000-0000-0000-000000000003', displayName: 'Leo', isMinor: false },
  { id: 'e1e1e1e1-0000-0000-0000-000000000004', displayName: 'Nora', isMinor: true },
  { id: 'c1c1c1c1-0000-0000-0000-000000000005', displayName: 'Carla', isMinor: false },
];

const hogarAnaId = '1a1a1a1a-0000-0000-0000-000000000001';
const hogarCarlaId = '1c1c1c1c-0000-0000-0000-000000000002';

export async function seed(db: DB): Promise<void> {
  for (const acc of accounts) {
    await db.query(
      'INSERT INTO accounts (id, display_name, is_minor) VALUES ($1, $2, $3) ON CONFLICT (id) DO NOTHING',
      [acc.id, acc.displayName, acc.isMinor]
    );
  }

  await db.query(
    'INSERT INTO households (id, name) VALUES ($1, $2) ON CONFLICT (id) DO NOTHING',
    [hogarAnaId, 'Hogar Ana']
  );
  await db.query(
    'INSERT INTO households (id, name) VALUES ($1, $2) ON CONFLICT (id) DO NOTHING',
    [hogarCarlaId, 'Hogar Carla']
  );

  await db.query(
    'INSERT INTO memberships (account_id, household_id, role) VALUES ($1, $2, $3) ON CONFLICT (account_id, household_id) DO NOTHING',
    [accounts[0].id, hogarAnaId, 'admin']
  );
  await db.query(
    'INSERT INTO memberships (account_id, household_id, role) VALUES ($1, $2, $3) ON CONFLICT (account_id, household_id) DO NOTHING',
    [accounts[1].id, hogarAnaId, 'admin']
  );
  await db.query(
    'INSERT INTO memberships (account_id, household_id, role) VALUES ($1, $2, $3) ON CONFLICT (account_id, household_id) DO NOTHING',
    [accounts[2].id, hogarAnaId, 'adult']
  );
  await db.query(
    'INSERT INTO memberships (account_id, household_id, role) VALUES ($1, $2, $3) ON CONFLICT (account_id, household_id) DO NOTHING',
    [accounts[3].id, hogarAnaId, 'minor']
  );

  await db.query(
    'INSERT INTO memberships (account_id, household_id, role) VALUES ($1, $2, $3) ON CONFLICT (account_id, household_id) DO NOTHING',
    [accounts[4].id, hogarCarlaId, 'admin']
  );
}
