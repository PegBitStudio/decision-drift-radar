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
  Tab,
  TabList,
  TabPanel,
  Tabs,
  Text,
  TextArea,
  Textfield
} from '@forge/react';
import { invoke } from '@forge/bridge';

function getEventValue(e) {
  if (typeof e === 'string') return e;
  return e?.target?.value ?? '';
}

const ProjectPageApp = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const [formError, setFormError] = useState('');
  const [editError, setEditError] = useState('');
  const [title, setTitle] = useState('');
  const [statement, setStatement] = useState('');
  const [labels, setLabels] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editStatement, setEditStatement] = useState('');
  const [editLabels, setEditLabels] = useState('');
  const [editSourceUrl, setEditSourceUrl] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setActionError('');
    try {
      const res = await invoke('getProjectRadarData');
      setData(res);
    } catch (err) {
      setData({
        ok: false,
        errorMessage: err?.message || 'Failed to load project radar.'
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
    setBusy(true);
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
      setBusy(false);
    }
  };

  const handleCreateDecision = async () => {
    setFormError('');
    if (!title.trim() || !statement.trim()) {
      setFormError('Title and decision statement are required.');
      return;
    }
    setBusy(true);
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
      await loadData();
    } catch (err) {
      setFormError(err?.message || 'Failed to save decision.');
    } finally {
      setBusy(false);
    }
  };

  const handleStatusChange = async (decisionId, status) => {
    setActionError('');
    setBusy(true);
    try {
      const res = await invoke('updateDecisionStatus', {
        projectKey: data?.projectKey,
        decisionId,
        status
      });
      if (!res?.ok) {
        setActionError(res?.errorMessage || 'Could not update decision status.');
        return;
      }
      await loadData();
    } catch (err) {
      setActionError(err?.message || 'Failed to update decision status.');
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (dec) => {
    setEditError('');
    setEditingId(dec.id);
    setEditTitle(dec.title || '');
    setEditStatement(dec.statement || '');
    setEditLabels(Array.isArray(dec.labels) ? dec.labels.join(', ') : '');
    setEditSourceUrl(dec.sourceUrl || '');
  };

  const handleSaveEdit = async () => {
    setEditError('');
    if (!editTitle.trim() || !editStatement.trim()) {
      setEditError('Title and statement are required.');
      return;
    }
    setBusy(true);
    try {
      const res = await invoke('updateDecision', {
        projectKey: data?.projectKey,
        decisionId: editingId,
        title: editTitle,
        statement: editStatement,
        labels: editLabels,
        sourceUrl: editSourceUrl
      });
      if (!res?.ok) {
        setEditError(res?.errorMessage || 'Could not update decision.');
        return;
      }
      setEditingId(null);
      await loadData();
    } catch (err) {
      setEditError(err?.message || 'Failed to update decision.');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <Box padding="space.300">
        <Inline space="space.100" alignBlock="center">
          <Spinner size="medium" />
          <Text>Scanning active project issues against recorded decisions...</Text>
        </Inline>
      </Box>
    );
  }

  if (!data || !data.ok) {
    return (
      <SectionMessage title="Unable to load Decision Drift Radar" appearance="error">
        <Text>{data?.errorMessage || 'Unknown error occurred.'}</Text>
      </SectionMessage>
    );
  }

  const {
    decisions = [],
    radarItems = [],
    scanError = '',
    projectKey,
    canManage = false,
    scannedCount = 0,
    scanTruncated = false,
    scanLimit = 100
  } = data;
  const activeDecisionsCount = decisions.filter((d) => d.status !== 'archived').length;
  const conflictIssuesCount = radarItems.filter((item) => item.hasConflict).length;

  return (
    <Box padding="space.300">
      <Stack space="space.250">
        <Inline spread="space-between" alignBlock="center">
          <Stack space="space.050">
            <Heading as="h1">Decision Drift Radar — {projectKey}</Heading>
            <Text>
              Track project decisions and spot active Jira issues that may be drifting from them.
            </Text>
          </Stack>
          <ButtonGroup>
            {canManage && (
              <Button appearance="subtle" isDisabled={busy} onClick={handleSeedSamples}>
                Load sample decisions
              </Button>
            )}
            <Button appearance="primary" isDisabled={busy} onClick={loadData}>
              Refresh scan
            </Button>
          </ButtonGroup>
        </Inline>

        {actionError ? (
          <SectionMessage title="Action failed" appearance="error">
            <Text>{actionError}</Text>
          </SectionMessage>
        ) : null}

        {!canManage ? (
          <SectionMessage appearance="information">
            <Text>
              You can view decisions and drift here. Only project admins can add, edit, archive, or
              supersede decisions.
            </Text>
          </SectionMessage>
        ) : null}

        {scanTruncated ? (
          <SectionMessage appearance="information">
            <Text>
              Showing results for the {scanLimit} most recently updated open issues. Older open
              issues were not scanned.
            </Text>
          </SectionMessage>
        ) : null}

        {scanError ? (
          <SectionMessage title="Issue scan warning" appearance="warning">
            <Text>{scanError}</Text>
          </SectionMessage>
        ) : null}

        <Tabs id="radar-tabs">
          <TabList>
            <Tab>
              Drift Radar{' '}
              {conflictIssuesCount > 0 ? (
                <Badge appearance="important">{conflictIssuesCount}</Badge>
              ) : null}
            </Tab>
            <Tab>
              Decision Log <Badge>{activeDecisionsCount}</Badge>
            </Tab>
          </TabList>

          <TabPanel>
            <Box paddingBlockStart="space.200">
              {activeDecisionsCount === 0 ? (
                <SectionMessage title="No active decisions recorded yet" appearance="information">
                  <Stack space="space.100">
                    <Text>
                      Add a decision in the Decision Log tab or load sample decisions to scan open
                      issues in {projectKey}.
                    </Text>
                    {canManage && (
                      <Button appearance="primary" isDisabled={busy} onClick={handleSeedSamples}>
                        Load sample decisions
                      </Button>
                    )}
                  </Stack>
                </SectionMessage>
              ) : radarItems.length === 0 ? (
                <SectionMessage title="No active drift detected" appearance="discovery">
                  <Text>
                    Scanned {scannedCount} open issue{scannedCount === 1 ? '' : 's'} in {projectKey} against {activeDecisionsCount} active
                    decision{activeDecisionsCount === 1 ? '' : 's'}. No matches crossed the
                    relevance threshold.
                  </Text>
                </SectionMessage>
              ) : (
                <Stack space="space.150">
                  {radarItems.map((item) => (
                    <Box
                      key={item.issueKey}
                      padding="space.200"
                      backgroundColor="color.background.neutral.subtle"
                    >
                      <Stack space="space.100">
                        <Inline spread="space-between" alignBlock="center">
                          <Inline space="space.100" alignBlock="center">
                            <Link href={`/browse/${item.issueKey}`}>
                              {item.issueKey}: {item.summary}
                            </Link>
                            <Lozenge>{item.statusName}</Lozenge>
                          </Inline>
                          {item.hasConflict ? (
                            <Lozenge appearance="removed">Possible conflict</Lozenge>
                          ) : (
                            <Lozenge appearance="inprogress">Relevant context</Lozenge>
                          )}
                        </Inline>
                        {item.matches.map((m) => (
                          <Box
                            key={`${item.issueKey}-${m.decisionId}`}
                            padding="space.100"
                            backgroundColor="color.background.neutral"
                          >
                            <Stack space="space.050">
                              <Inline spread="space-between">
                                <Text>Decision: {m.decisionTitle}</Text>
                                <Lozenge
                                  appearance={
                                    m.reviewState === 'confirmed'
                                      ? 'removed'
                                      : m.reviewState === 'dismissed'
                                        ? 'default'
                                        : 'inprogress'
                                  }
                                >
                                  {m.reviewState}
                                </Lozenge>
                              </Inline>
                              <Text>{m.explanation}</Text>
                              {m.reviewNote ? <Text>Review note: {m.reviewNote}</Text> : null}
                            </Stack>
                          </Box>
                        ))}
                      </Stack>
                    </Box>
                  ))}
                </Stack>
              )}
            </Box>
          </TabPanel>

          <TabPanel>
            <Box paddingBlockStart="space.200">
              <Stack space="space.200">
                {canManage && (
                <Box padding="space.200" backgroundColor="color.background.neutral">
                  <Stack space="space.100">
                    <Heading as="h3">Record a new decision</Heading>
                    {formError ? (
                      <SectionMessage appearance="error">
                        <Text>{formError}</Text>
                      </SectionMessage>
                    ) : null}
                    <Textfield
                      name="title"
                      placeholder="Decision title"
                      value={title}
                      onChange={(e) => setTitle(getEventValue(e))}
                    />
                    <TextArea
                      name="statement"
                      placeholder="Decision statement and rationale"
                      value={statement}
                      onChange={(e) => setStatement(getEventValue(e))}
                    />
                    <Textfield
                      name="labels"
                      placeholder="Labels (comma-separated, e.g., api, billing, webhooks)"
                      value={labels}
                      onChange={(e) => setLabels(getEventValue(e))}
                    />
                    <Textfield
                      name="sourceUrl"
                      placeholder="Optional https:// source URL"
                      value={sourceUrl}
                      onChange={(e) => setSourceUrl(getEventValue(e))}
                    />
                    <Inline>
                      <Button appearance="primary" isDisabled={busy} onClick={handleCreateDecision}>
                        Save decision
                      </Button>
                    </Inline>
                  </Stack>
                </Box>
                )}

                {decisions.map((dec) => (
                  <Box
                    key={dec.id}
                    padding="space.150"
                    backgroundColor="color.background.neutral.subtle"
                  >
                    {editingId === dec.id ? (
                      <Stack space="space.100">
                        <Heading as="h4">Edit decision</Heading>
                        {editError ? (
                          <SectionMessage appearance="error">
                            <Text>{editError}</Text>
                          </SectionMessage>
                        ) : null}
                        <Textfield
                          name="editTitle"
                          value={editTitle}
                          onChange={(e) => setEditTitle(getEventValue(e))}
                        />
                        <TextArea
                          name="editStatement"
                          value={editStatement}
                          onChange={(e) => setEditStatement(getEventValue(e))}
                        />
                        <Textfield
                          name="editLabels"
                          placeholder="Labels (comma-separated)"
                          value={editLabels}
                          onChange={(e) => setEditLabels(getEventValue(e))}
                        />
                        <Textfield
                          name="editSourceUrl"
                          placeholder="Optional https:// source URL"
                          value={editSourceUrl}
                          onChange={(e) => setEditSourceUrl(getEventValue(e))}
                        />
                        <ButtonGroup>
                          <Button appearance="primary" isDisabled={busy} onClick={handleSaveEdit}>
                            Save changes
                          </Button>
                          <Button
                            appearance="subtle"
                            isDisabled={busy}
                            onClick={() => {
                              setEditError('');
                              setEditingId(null);
                            }}
                          >
                            Cancel
                          </Button>
                        </ButtonGroup>
                      </Stack>
                    ) : (
                      <Stack space="space.100">
                        <Inline spread="space-between" alignBlock="center">
                          <Heading as="h4">{dec.title}</Heading>
                          <Lozenge
                            appearance={
                              dec.status === 'active'
                                ? 'success'
                                : dec.status === 'superseded'
                                  ? 'moved'
                                  : 'default'
                            }
                          >
                            {dec.status}
                          </Lozenge>
                        </Inline>
                        <Text>{dec.statement}</Text>
                        <Inline spread="space-between" alignBlock="center">
                          <Inline space="space.100" alignBlock="center">
                            <Text>
                              Owner: {dec.owner}
                              {dec.labels?.length ? ` · Labels: ${dec.labels.join(', ')}` : ''}
                            </Text>
                            {dec.sourceUrl ? (
                              <Link href={dec.sourceUrl} openNewTab>
                                View source
                              </Link>
                            ) : null}
                          </Inline>
                          {canManage && (
                          <ButtonGroup>
                            <Button
                              appearance="subtle"
                              isDisabled={busy}
                              onClick={() => startEdit(dec)}
                            >
                              Edit
                            </Button>
                            {dec.status !== 'superseded' && (
                              <Button
                                appearance="subtle"
                                isDisabled={busy}
                                onClick={() => handleStatusChange(dec.id, 'superseded')}
                              >
                                Supersede
                              </Button>
                            )}
                            {dec.status !== 'active' && (
                              <Button
                                appearance="subtle"
                                isDisabled={busy}
                                onClick={() => handleStatusChange(dec.id, 'active')}
                              >
                                Restore
                              </Button>
                            )}
                            {dec.status !== 'archived' && (
                              <Button
                                appearance="subtle"
                                isDisabled={busy}
                                onClick={() => handleStatusChange(dec.id, 'archived')}
                              >
                                Archive
                              </Button>
                            )}
                          </ButtonGroup>
                          )}
                        </Inline>
                      </Stack>
                    )}
                  </Box>
                ))}
              </Stack>
            </Box>
          </TabPanel>
        </Tabs>
      </Stack>
    </Box>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <ProjectPageApp />
  </React.StrictMode>
);
