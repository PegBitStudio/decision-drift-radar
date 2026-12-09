/**
 * Built-in sample decisions for quick judge onboarding and local testing.
 * Includes scenarios that trigger both a possible conflict and a relevant non-conflict.
 */
function buildSampleDecisions(projectKey, ownerName = 'Project Lead') {
  const now = new Date().toISOString();
  return [
    {
      id: `dec-${projectKey}-graphql-freeze`,
      projectKey,
      title: 'Exclude public GraphQL endpoints in v1 API',
      statement:
        'We decided to exclude public GraphQL endpoints in v1 and standardize on versioned REST endpoints behind API gateway auth.',
      labels: ['api', 'architecture', 'v1'],
      owner: ownerName,
      sourceUrl: '',
      status: 'active',
      createdAt: now,
      updatedAt: now
    },
    {
      id: `dec-${projectKey}-webhook-retries`,
      projectKey,
      title: 'Use exponential backoff with idempotency keys for webhooks',
      statement:
        'All outbound webhook deliveries must include an idempotency key header and use exponential backoff retries instead of polling.',
      labels: ['webhooks', 'reliability'],
      owner: ownerName,
      sourceUrl: '',
      status: 'active',
      createdAt: now,
      updatedAt: now
    },
    {
      id: `dec-${projectKey}-postgres-primary`,
      projectKey,
      title: 'Keep Postgres as the primary relational store',
      statement:
        'Core billing and user entitlement records remain in Postgres; avoid introducing MongoDB for transactional data.',
      labels: ['database', 'billing'],
      owner: ownerName,
      sourceUrl: '',
      status: 'active',
      createdAt: now,
      updatedAt: now
    }
  ];
}

module.exports = {
  buildSampleDecisions
};
