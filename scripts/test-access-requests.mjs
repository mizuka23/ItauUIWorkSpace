import fs from 'node:fs';
import assert from 'node:assert/strict';

const rules = fs.readFileSync('firestore.rules', 'utf8');
const cloud = fs.readFileSync('public/cloud.js', 'utf8');
const html = fs.readFileSync('public/index.html', 'utf8');

// 1. Validate firestore.rules access_requests & optional name in access
assert(rules.includes('match /access_requests/{email}'), 'Regra access_requests ausente em firestore.rules');
assert(rules.includes("request.resource.data.keys().hasOnly(['email','uid','requestedAt'])"), 'Campos de access_requests devem ser restritos');
assert(rules.includes('allow list: if admin();'), 'Listagem de solicitações deve ser restrita a admin');
assert(rules.includes('allow delete: if admin();'), 'Exclusão de solicitações deve ser restrita a admin');
assert(rules.includes("d.keys().hasOnly(['role','company','name','updatedBy','updatedAt'])"), 'Campo opcional name deve ser permitido em access');
assert(rules.includes("email != request.auth.token.email.lower()"), 'Proteção contra auto-alteração/auto-exclusão deve ser mantida');
assert(rules.includes("resource.data.role != 'admin'"), 'Alteração de empresa/perfil deve ser restrita a usuários não administradores');
assert(rules.includes("company() == 'Turner' && role() in ['editor','admin']"), 'Apenas Turner pode editar dados');
assert(rules.includes("company() == 'Turner' && role() == 'admin'"), 'Apenas Turner pode ser admin');
assert(rules.includes("d.company == 'Itaú' && d.role == 'viewer'"), 'Itaú deve ser exclusivamente viewer');

// 2. Validate HTML elements for Team Access Card
for (const id of [
  'cloud-members',
  'cloud-members-refresh',
  'cloud-members-close',
  'cloud-pending-box',
  'cloud-pending-title',
  'cloud-pending-list',
  'cloud-member-form',
  'cloud-member-email',
  'cloud-member-name',
  'cloud-member-company',
  'cloud-member-role',
  'cloud-member-submit',
  'cloud-member-feedback',
  'cloud-member-list',
]) {
  assert(html.includes(`id="${id}"`), `Elemento #${id} ausente em public/index.html`);
}

// 3. Validate cloud.js wiring
for (const token of [
  'deleteDoc',
  'registerAccessRequest',
  'upsertTeamAccess',
  "'access_requests'",
  'data-req-approve',
  'data-req-dismiss',
  'allowedRolesForCompany',
  'normalizeRoleForCompany',
  'data-member-company',
  'data-member-role',
  'data-member-save',
  'data-member-revoke',
  'stopRequestsWatch',
]) {
  assert(cloud.includes(token), `Trecho esperado ausente em public/cloud.js: ${token}`);
}

console.log('PASS: regras do Firestore, registro automatico de solicitacoes e painel Acessos da Equipe validados.');
