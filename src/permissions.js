const api = require('@forge/api');
const { route } = api;

const MANAGE_DENIED_MESSAGE =
  'Only project admins can add, edit, archive, or supersede project decisions.';

/**
 * Decisions apply to a whole project, so only people who administer that
 * project (or Jira admins) may change them. Anyone who can see an issue can
 * still confirm or dismiss a match on it.
 */
async function canManageDecisions(projectKey) {
  if (!projectKey) return false;
  try {
    const res = await api
      .asUser()
      .requestJira(
        route`/rest/api/3/mypermissions?projectKey=${projectKey}&permissions=ADMINISTER_PROJECTS,ADMINISTER`
      );
    if (!res.ok) return false;
    const data = await res.json();
    const perms = data?.permissions || {};
    return Boolean(perms.ADMINISTER_PROJECTS?.havePermission || perms.ADMINISTER?.havePermission);
  } catch (_err) {
    return false;
  }
}

module.exports = { canManageDecisions, MANAGE_DENIED_MESSAGE };
