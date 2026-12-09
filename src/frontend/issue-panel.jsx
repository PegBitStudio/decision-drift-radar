import React, { useEffect, useState, useCallback } from 'react';
import ForgeReconciler, {
  Badge,
  Box,
  Button,
  ButtonGroup,
  Heading,
  Inline,
  Link,
  Lozenge,
  SectionMessage,
  Spinner,
  Stack,
  Text,
  TextArea,
  Textfield
} from '@forge/react';
import { invoke } from '@forge/bridge';

function reviewAppearance(state) {
  if (state === 'confirmed') return 'removed';
  if (state === 'dismissed') return 'default';
  if (state === 'superseded') return 'moved';
  return 'inprogress';
}

function reviewLabel(state) {
  if (state === 'confirmed') return 'Confirmed conflict';
  if (state === 'dismissed') return 'Dismissed';
  if (state === 'superseded') return 'Decision superseded';
  return 'Needs review';
}

function getEventValue(e) {
  if (typeof e === 'string') return e;
  return e?.target?.value ?? '';
}

const App = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [formError, setFormError] = useState('');
  const [title, setTitle] = useState('');
  const [statement, setStatement] = useState('');
  const [labels, setLabels] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [reviewNotes, setReviewNotes] = useState({});

  const loadData = useCallback(async () => {
    setLoading(true);
    setActionError('');
    try {
      const res = await invoke('getIssuePanelData');
      setData(res);
    } catch (err) {
      setData({
        ok: false,
        errorMessage: err?.message || 'Failed to load Decision Drift Radar.'
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSeedSamples = async () => {
    setActionError('');
    setBusyId('seed');
    try {
      const res = await invoke('seedSampleDecisions', { projectKey: data?.projectKey });
      if (!res?.ok) {
        setActionError(res?.errorMessage || 'Could not load sample decisions.');
        return;
      }
      await loadData();
    } catch (err) {
      setActionError(err?.message || 'Failed to load sample decisions.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateDecision = async () => {
    setFormError('');
    if (!title.trim() || !statement.trim()) {
      setFormError('Please enter both a decision title and statement.');
      return;
    }
    setBusyId('create');
    try {
      const res = await invoke('createDecision', {
        projectKey: data?.projectKey,
        title,
        statement,
        labels,
        sourceUrl
      });

      if (!res?.ok) {
        setFormError(res?.errorMessage || 'Could not save decision.');
        return;
      }

      setTitle('');
      setStatement('');
      setLabels('');
      setSourceUrl('');
      setShowForm(false);
      await loadData();
    } catch (err) {
      setFormError(err?.message || 'Failed to save decision.');
    } finally {
      setBusyId(null);
    }
  };

  const handleReview = async (decisionId, state) => {
    setActionError('');
    setBusyId(`${decisionId}:${state}`);
    try {
      const res = await invoke('submitReview', {
        projectKey: data?.projectKey,
        issueKey: data?.issue?.key,
        decisionId,
        state,
        note: reviewNotes[decisionId] || ''
      });
      if (!res?.ok) {
        setActionError(res?.errorMessage || 'Could not save review.');
        return;
      }
      setReviewNotes((prev) => ({ ...prev, [decisionId]: '' }));
      await loadData();
    } catch (err) {
      setActionError(err?.message || 'Failed to save review.');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <Box padding="space.200">
        <Inline space="space.100" alignBlock="center">
          <Spinner size="small" />
          <Text>Checking project decisions against this issue...</Text>
        </Inline>
      </Box>
    );
  }

  if (!data || !data.ok) {
    return (
      <SectionMessage
        title="Unable to load Decision Drift Radar"
        appearance={data?.errorType === 'permission_denied' ? 'warning' : 'error'}
      >
        <Text>{data?.errorMessage || 'Unknown error occurred.'}</Text>
      </SectionMessage>
    );
  }

  const { matches = [], reviews = {}, decisionsCount = 0, issue, canManage = false } = data;
  const activeConflictCount = matches.filter(
    (m) => m.classification === 'possible_conflict' && reviews[m.decisionId]?.state !== 'dismissed'
  ).length;

  return (
    <Stack space="space.200">
      <Inline spread="space-between" alignBlock="center">
        <Inline space="space.100" alignBlock="center">
          <Heading as="h3">Decision Drift Radar</Heading>
          {activeConflictCount > 0 && <Badge appearance="important">{activeConflictCount}</Badge>}
        </Inline>
        <ButtonGroup>
          {canManage && (
            <Button
              appearance="subtle"
              onClick={() => {
                setFormError('');
                setShowForm((prev) => !prev);
              }}
            >
              {showForm ? 'Cancel' : '+ Record decision'}
            </Button>
          )}
          <Button appearance="subtle" onClick={loadData}>
            Refresh
          </Button>
        </ButtonGroup>
      </Inline>

      {actionError ? (
        <SectionMessage appearance="error">
          <Text>{actionError}</Text>
        </SectionMessage>
      ) : null}

      {canManage && showForm && (
        <Box padding="space.150" backgroundColor="color.background.neutral">
          <Stack space="space.100">
            <Heading as="h4">Record a project decision</Heading>
            {formError && (
              <SectionMessage appearance="error">
                <Text>{formError}</Text>
              </SectionMessage>
            )}
            <Textfield
              name="title"
              placeholder="Decision title (e.g., Exclude public GraphQL in v1)"
              value={title}
              onChange={(e) => setTitle(getEventValue(e))}
            />
            <TextArea
              name="statement"
              placeholder="What was decided and why?"
              value={statement}
              onChange={(e) => setStatement(getEventValue(e))}
            />
            <Textfield
              name="labels"
              placeholder="Labels (comma-separated, e.g., api, architecture, v1)"
              value={labels}
              onChange={(e) => setLabels(getEventValue(e))}
            />
            <Textfield
              name="sourceUrl"
              placeholder="Optional https:// source URL (Confluence page, ADR, or meeting notes)"
              value={sourceUrl}
              onChange={(e) => setSourceUrl(getEventValue(e))}
            />
            <Inline space="space.100">
              <Button
                appearance="primary"
                isDisabled={busyId === 'create'}
                onClick={handleCreateDecision}
              >
                {busyId === 'create' ? 'Saving...' : 'Save decision'}
              </Button>
            </Inline>
          </Stack>
        </Box>
      )}

      {decisionsCount === 0 ? (
        <SectionMessage title="No active project decisions recorded yet" appearance="information">
          <Stack space="space.100">
            <Text>
              {canManage
                ? `Record a project decision or load sample decisions to see how Decision Drift Radar flags possible conflicts and relevant context on ${issue?.key}.`
                : 'Ask a project admin to record project decisions. Decision Drift Radar will then check this issue against them.'}
            </Text>
            {canManage && (
            <Inline space="space.100">
              <Button
                appearance="primary"
                isDisabled={busyId === 'seed'}
                onClick={handleSeedSamples}
              >
                {busyId === 'seed' ? 'Loading...' : 'Load sample decisions'}
              </Button>
              <Button appearance="subtle" onClick={() => setShowForm(true)}>
                Record decision
              </Button>
            </Inline>
            )}
          </Stack>
        </SectionMessage>
      ) : matches.length === 0 ? (
        <SectionMessage title="No matching decisions for this issue" appearance="discovery">
          <Text>
            Checked {decisionsCount} active project decision{decisionsCount === 1 ? '' : 's'} against{' '}
            {issue?.key}. No label or topic overlap crossed the relevance threshold.
          </Text>
        </SectionMessage>
      ) : (
        <Stack space="space.150">
          {matches.map((match) => {
            const review = reviews[match.decisionId];
            const isConflict = match.classification === 'possible_conflict';
            const isSuperseded = match.decisionStatus === 'superseded';

            return (
              <Box
                key={match.decisionId}
                padding="space.150"
                backgroundColor="color.background.neutral.subtle"
              >
                <Stack space="space.100">
                  <Inline spread="space-between" alignBlock="center">
                    <Inline space="space.075">
                      <Lozenge appearance={isConflict ? 'removed' : 'inprogress'}>
                        {isConflict ? 'Possible conflict' : 'Relevant decision'}
                      </Lozenge>
                      {isSuperseded && <Lozenge appearance="moved">Superseded</Lozenge>}
                      {review && (
                        <Lozenge appearance={reviewAppearance(review.state)}>
                          {reviewLabel(review.state)}
                        </Lozenge>
                      )}
                    </Inline>
                    <Text>Score: {match.score}</Text>
                  </Inline>

                  <Heading as="h4">{match.decisionTitle}</Heading>
                  <Text>{match.decisionStatement}</Text>

                  <Box padding="space.100" backgroundColor="color.background.neutral">
                    <Stack space="space.050">
                      <Text>Evidence: {match.explanation}</Text>
                      {match.matchedLabels.length > 0 && (
                        <Text>Matched labels: {match.matchedLabels.join(', ')}</Text>
                      )}
                      {match.matchedTerms.length > 0 && (
                        <Text>Matched terms: {match.matchedTerms.join(', ')}</Text>
                      )}
                    </Stack>
                  </Box>

                  <Inline spread="space-between" alignBlock="center">
                    <Text>
                      Owner: {match.decisionOwner}
                      {review
                        ? ` · Reviewed by ${review.reviewer} (${new Date(review.reviewedAt).toLocaleDateString()})`
                        : ''}
                    </Text>
                    {match.decisionSourceUrl ? (
                      <Link href={match.decisionSourceUrl} openNewTab>
                        View source
                      </Link>
                    ) : null}
                  </Inline>

                  {review?.note ? (
                    <Text>Review note: {review.note}</Text>
                  ) : null}

                  <Textfield
                    name={`note-${match.decisionId}`}
                    placeholder="Optional review note (e.g., Approved exception or follow-up)"
                    value={reviewNotes[match.decisionId] || ''}
                    onChange={(e) =>
                      setReviewNotes((prev) => ({
                        ...prev,
                        [match.decisionId]: getEventValue(e)
                      }))
                    }
                  />

                  <ButtonGroup>
                    <Button
                      appearance={review?.state === 'confirmed' ? 'danger' : 'default'}
                      isDisabled={Boolean(busyId)}
                      onClick={() => handleReview(match.decisionId, 'confirmed')}
                    >
                      Confirm conflict
                    </Button>
                    <Button
                      appearance="subtle"
                      isDisabled={Boolean(busyId)}
                      onClick={() => handleReview(match.decisionId, 'dismissed')}
                    >
                      Dismiss
                    </Button>
                    {canManage && (
                      <Button
                        appearance="subtle"
                        isDisabled={Boolean(busyId) || isSuperseded}
                        onClick={() => handleReview(match.decisionId, 'superseded')}
                      >
                        Supersede for whole project
                      </Button>
                    )}
                  </ButtonGroup>
                </Stack>
              </Box>
            );
          })}
        </Stack>
      )}
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
