import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  Pressable,
  RefreshControl,
  Alert,
  StyleSheet,
} from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { fetchIssue, fetchComments, updateIssueStatus, addComment } from '@/src/api/issues';
import { StatusBadge } from '@/src/components/StatusBadge';
import { formatDateTime, formatRelative } from '@/src/utils/date';
import { AGENT_TYPE_LABELS, AGENT_TYPE_ICONS } from '@/src/utils/status';
import type { Issue, IssueComment } from '@/src/types/issue';

export default function IssueDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [issue, setIssue] = useState<Issue | null>(null);
  const [comments, setComments] = useState<IssueComment[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    const [issueData, commentsData] = await Promise.all([
      fetchIssue(id),
      fetchComments(id),
    ]);
    setIssue(issueData);
    setComments(commentsData);
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const handleApprove = () => {
    Alert.alert('Approve', `Close issue #${id}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Approve',
        onPress: async () => {
          try {
            await updateIssueStatus(id!, 'closed');
            await load();
          } catch (e) {
            Alert.alert('Error', e instanceof Error ? e.message : 'Failed');
          }
        },
      },
    ]);
  };

  const handleReject = () => {
    if (!commentText.trim()) {
      Alert.alert('Error', '差し戻し理由をコメントに入力してください。');
      return;
    }
    Alert.alert('Reject', `Reject issue #${id}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reject',
        style: 'destructive',
        onPress: async () => {
          try {
            await addComment(id!, commentText.trim());
            await updateIssueStatus(id!, 'pending');
            setCommentText('');
            await load();
          } catch (e) {
            Alert.alert('Error', e instanceof Error ? e.message : 'Failed');
          }
        },
      },
    ]);
  };

  const handlePostComment = async () => {
    const text = commentText.trim();
    if (!text || submitting) return;
    setSubmitting(true);
    try {
      await addComment(id!, text);
      setCommentText('');
      await load();
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (!issue) {
    return (
      <View style={styles.center}>
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: `#${id}` }} />
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#7c5bf5" />}
      >
        <View style={styles.metaRow}>
          <StatusBadge status={issue.status} />
          {issue.agentType && (
            <Text style={styles.agentType}>
              {AGENT_TYPE_ICONS[issue.agentType]} {AGENT_TYPE_LABELS[issue.agentType]}
            </Text>
          )}
        </View>

        <Text style={styles.title}>{issue.title}</Text>

        <View style={styles.metaInfo}>
          <Text style={styles.metaText}>Created: {formatDateTime(issue.createdAt)}</Text>
          <Text style={styles.metaText}>Updated: {formatRelative(issue.updatedAt)}</Text>
          {issue.parentId && (
            <Pressable onPress={() => router.push(`/issue/${issue.parentId}`)}>
              <Text style={styles.parentLink}>Parent: #{issue.parentId}</Text>
            </Pressable>
          )}
        </View>

        <View style={styles.bodySection}>
          <Text style={styles.sectionLabel}>Description</Text>
          <View style={styles.bodyBox}>
            <Text style={styles.bodyText}>{issue.body || 'No description'}</Text>
          </View>
        </View>

        <View style={styles.commentsSection}>
          <Text style={styles.sectionLabel}>Comments ({comments.length})</Text>
          {comments.length === 0 ? (
            <Text style={styles.noComments}>No comments yet</Text>
          ) : (
            comments.map((c) => (
              <View key={c.id} style={styles.commentCard}>
                <Text style={styles.commentMeta}>{formatDateTime(c.createdAt)}</Text>
                <Text style={styles.commentBody}>{c.body}</Text>
              </View>
            ))
          )}
        </View>

        {issue.status === 'review' && (
          <View style={styles.actionRow}>
            <Pressable style={[styles.actionBtn, styles.approveBtn]} onPress={handleApprove}>
              <Text style={styles.actionBtnText}>Approve</Text>
            </Pressable>
            <Pressable style={[styles.actionBtn, styles.rejectBtn]} onPress={handleReject}>
              <Text style={styles.actionBtnText}>Reject</Text>
            </Pressable>
          </View>
        )}

        <View style={styles.commentInput}>
          <TextInput
            style={styles.commentTextInput}
            value={commentText}
            onChangeText={setCommentText}
            placeholder="コメントを入力..."
            placeholderTextColor="#555"
            multiline
          />
          <Pressable
            style={[styles.postBtn, (!commentText.trim() || submitting) && { opacity: 0.4 }]}
            onPress={handlePostComment}
            disabled={!commentText.trim() || submitting}
          >
            <Text style={styles.postBtnText}>Post</Text>
          </Pressable>
        </View>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0f1a',
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0f0f1a',
  },
  loadingText: {
    color: '#666',
    fontSize: 14,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  agentType: {
    color: '#888',
    fontSize: 13,
  },
  title: {
    color: '#e0e0e0',
    fontSize: 20,
    fontWeight: '700',
    lineHeight: 26,
    marginBottom: 12,
  },
  metaInfo: {
    gap: 4,
    marginBottom: 20,
  },
  metaText: {
    color: '#666',
    fontSize: 12,
  },
  parentLink: {
    color: '#a78bfa',
    fontSize: 12,
    textDecorationLine: 'underline',
  },
  bodySection: {
    marginBottom: 24,
  },
  sectionLabel: {
    color: '#888',
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  bodyBox: {
    backgroundColor: '#1e1e2e',
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: '#2e2e3e',
  },
  bodyText: {
    color: '#ccc',
    fontSize: 14,
    lineHeight: 20,
  },
  commentsSection: {
    marginBottom: 20,
  },
  noComments: {
    color: '#555',
    fontSize: 13,
    fontStyle: 'italic',
  },
  commentCard: {
    backgroundColor: '#1e1e2e',
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#2e2e3e',
  },
  commentMeta: {
    color: '#666',
    fontSize: 11,
    marginBottom: 4,
  },
  commentBody: {
    color: '#ccc',
    fontSize: 13,
    lineHeight: 18,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  approveBtn: {
    backgroundColor: '#16a34a',
  },
  rejectBtn: {
    backgroundColor: '#dc2626',
  },
  actionBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },
  commentInput: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-end',
  },
  commentTextInput: {
    flex: 1,
    backgroundColor: '#1e1e2e',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: '#e0e0e0',
    fontSize: 14,
    maxHeight: 80,
    borderWidth: 1,
    borderColor: '#2e2e3e',
  },
  postBtn: {
    backgroundColor: '#7c5bf5',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  postBtnText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
});
