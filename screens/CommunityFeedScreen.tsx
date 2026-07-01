import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput,
  Modal, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTheme, ThemeColors } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';

interface Post {
  id: string;
  author: string;
  avatar: string;
  location: string;
  country: string;
  timeAgo: string;
  caption: string;
  tags: string[];
  likes: number;
  comments: number;
  liked: boolean;
  saved: boolean;
  tip?: string;
  category: 'tip' | 'photo' | 'review' | 'question';
}

const INITIAL_POSTS: Post[] = [
  {
    id: '1', author: 'Sarah K.', avatar: '👩‍🦱', location: 'Santorini', country: '🇬🇷',
    timeAgo: '2h ago', category: 'tip',
    caption: 'Best kept secret in Santorini — skip Oia sunset (too crowded!) and head to Imerovigli instead. Same views, half the people, and you can actually get a table at a cliffside restaurant without a 2-hour wait.',
    tags: ['Santorini', 'Greece', 'InsiderTip', 'Sunset'],
    likes: 284, comments: 31, liked: false, saved: false,
    tip: 'Book Imerovigli restaurants at least 3 days ahead. Ask for a table on the outer terrace.',
  },
  {
    id: '2', author: 'Marco R.', avatar: '👨', location: 'Tokyo', country: '🇯🇵',
    timeAgo: '5h ago', category: 'photo',
    caption: 'Cherry blossom season in Shinjuku Gyoen was absolutely worth fighting the crowds for. Arrived at 8am right when gates opened — had the whole park almost to ourselves for the first 30 mins!',
    tags: ['Tokyo', 'Japan', 'CherryBlossom', 'HiddenGems'],
    likes: 1102, comments: 87, liked: true, saved: true,
    tip: 'Shinjuku Gyoen entry is ¥500. The French garden section blooms a week later than the Japanese garden — double your blossom window.',
  },
  {
    id: '3', author: 'Amira T.', avatar: '👩', location: 'Marrakech', country: '🇲🇦',
    timeAgo: '1d ago', category: 'review',
    caption: 'The medina was overwhelming at first but after day 2 I loved getting lost in it. Pro tip: if a "friendly local" offers to guide you to a shop, they get commission. Not bad, just know what you\'re getting into.',
    tags: ['Marrakech', 'Morocco', 'SoloTravel', 'TravelTips'],
    likes: 567, comments: 45, liked: false, saved: false,
  },
  {
    id: '4', author: 'James L.', avatar: '👨‍💼', location: 'Bali', country: '🇮🇩',
    timeAgo: '1d ago', category: 'question',
    caption: 'Anyone been to Bali recently — is the Gili Islands boat transfer still running from Sanur Beach? Planning a trip in August and want to avoid the tourist boats if possible.',
    tags: ['Bali', 'Indonesia', 'GiliIslands', 'TravelAdvice'],
    likes: 12, comments: 23, liked: false, saved: false,
  },
  {
    id: '5', author: 'Priya M.', avatar: '👩‍🦰', location: 'Rome', country: '🇮🇹',
    timeAgo: '2d ago', category: 'tip',
    caption: 'Romans eat dinner LATE. Most restaurants don\'t fill up until 9pm. Show up at 7:30 and you get the best table, fastest service, and often a free limoncello at the end because you\'re so easy to deal with 😂',
    tags: ['Rome', 'Italy', 'FoodTravel', 'EatLikeALocal'],
    likes: 892, comments: 64, liked: false, saved: true,
    tip: 'Avoid any restaurant with photos on the menu near major tourist sites. Walk 2 blocks away minimum.',
  },
  {
    id: '6', author: 'Chen W.', avatar: '👨‍🎓', location: 'Kyoto', country: '🇯🇵',
    timeAgo: '3d ago', category: 'photo',
    caption: 'Fushimi Inari at 5am. No tourists. Just foxes and torii gates. Set an alarm — you won\'t regret it.',
    tags: ['Kyoto', 'Japan', 'FushimiInari', 'EarlyBird'],
    likes: 2341, comments: 156, liked: true, saved: true,
  },
];

const CATEGORIES = ['All', 'Tips', 'Photos', 'Reviews', 'Questions'];
const CATEGORY_MAP: Record<string, string> = { Tips: 'tip', Photos: 'photo', Reviews: 'review', Questions: 'question' };

const CATEGORY_CONFIG: Record<string, { color: string; bg: string; icon: string; label: string }> = {
  tip:      { color: '#10B981', bg: '#D1FAE5', icon: 'bulb-outline', label: 'Tip' },
  photo:    { color: '#0066CC', bg: '#EFF6FF', icon: 'camera-outline', label: 'Photo' },
  review:   { color: '#8B5CF6', bg: '#EDE9FE', icon: 'star-outline', label: 'Review' },
  question: { color: '#F59E0B', bg: '#FEF3C7', icon: 'help-circle-outline', label: 'Question' },
};

export default function CommunityFeedScreen() {
  const theme = useTheme();
  const navigation = useNavigation<any>();
  const showToast = useToast();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [posts, setPosts] = useState<Post[]>(INITIAL_POSTS);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [postModal, setPostModal] = useState(false);
  const [newCaption, setNewCaption] = useState('');
  const [newLocation, setNewLocation] = useState('');
  const [newCategory, setNewCategory] = useState<Post['category']>('tip');
  const [newTags, setNewTags] = useState('');
  const [posting, setPosting] = useState(false);
  const [expandedTip, setExpandedTip] = useState<string | null>(null);

  const toggleLike = (id: string) => {
    setPosts(prev => prev.map(p =>
      p.id === id ? { ...p, liked: !p.liked, likes: p.liked ? p.likes - 1 : p.likes + 1 } : p
    ));
  };

  const toggleSave = (id: string) => {
    setPosts(prev => prev.map(p => p.id === id ? { ...p, saved: !p.saved } : p));
    const post = posts.find(p => p.id === id);
    showToast(post?.saved ? 'Removed from saved' : 'Saved to your collection', 'success');
  };

  const submitPost = async () => {
    if (!newCaption.trim() || !newLocation.trim()) {
      showToast('Caption and location are required', 'error');
      return;
    }
    setPosting(true);
    await new Promise(r => setTimeout(r, 1500));
    const newPost: Post = {
      id: Date.now().toString(),
      author: 'You',
      avatar: '😊',
      location: newLocation.trim(),
      country: '🌍',
      timeAgo: 'just now',
      caption: newCaption.trim(),
      tags: newTags.split(',').map(t => t.trim()).filter(Boolean),
      likes: 0, comments: 0, liked: false, saved: false,
      category: newCategory,
    };
    setPosts(prev => [newPost, ...prev]);
    setPosting(false);
    setPostModal(false);
    setNewCaption(''); setNewLocation(''); setNewTags('');
    showToast('Post shared with the community!', 'success');
  };

  const filtered = posts.filter(p => {
    const matchesFilter = filter === 'All' || p.category === CATEGORY_MAP[filter];
    const matchesSearch = !search || p.caption.toLowerCase().includes(search.toLowerCase())
      || p.location.toLowerCase().includes(search.toLowerCase())
      || p.tags.some(t => t.toLowerCase().includes(search.toLowerCase()));
    return matchesFilter && matchesSearch;
  });

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Travel Community</Text>
        <TouchableOpacity style={styles.newPostBtn} onPress={() => setPostModal(true)}>
          <Ionicons name="add" size={22} color="#0066CC" />
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View style={styles.searchBar}>
        <Ionicons name="search-outline" size={16} color={theme.textSub} />
        <TextInput
          style={styles.searchInput} value={search} onChangeText={setSearch}
          placeholder="Search tips, destinations, tags…"
          placeholderTextColor={theme.placeholder}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Ionicons name="close-circle" size={16} color={theme.textSub} />
          </TouchableOpacity>
        )}
      </View>

      {/* Category filter */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterRow}>
        {CATEGORIES.map(c => (
          <TouchableOpacity key={c} style={[styles.filterChip, filter === c && styles.filterChipActive]} onPress={() => setFilter(c)}>
            <Text style={[styles.filterText, filter === c && styles.filterTextActive]}>{c}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <Text style={styles.count}>{filtered.length} posts</Text>

        {filtered.map(post => {
          const catCfg = CATEGORY_CONFIG[post.category];
          return (
            <View key={post.id} style={styles.postCard}>
              {/* Post header */}
              <View style={styles.postHeader}>
                <View style={styles.avatarWrap}>
                  <Text style={styles.avatarText}>{post.avatar}</Text>
                </View>
                <View style={styles.postMeta}>
                  <Text style={styles.postAuthor}>{post.author}</Text>
                  <View style={styles.postLocRow}>
                    <Text style={styles.postCountry}>{post.country}</Text>
                    <Text style={styles.postLocation}>{post.location}</Text>
                    <Text style={styles.postTime}>· {post.timeAgo}</Text>
                  </View>
                </View>
                <View style={[styles.catBadge, { backgroundColor: catCfg.bg }]}>
                  <Ionicons name={catCfg.icon as any} size={11} color={catCfg.color} />
                  <Text style={[styles.catBadgeText, { color: catCfg.color }]}>{catCfg.label}</Text>
                </View>
              </View>

              {/* Caption */}
              <Text style={styles.caption}>{post.caption}</Text>

              {/* Insider tip */}
              {post.tip && (
                <TouchableOpacity
                  style={styles.tipBox}
                  onPress={() => setExpandedTip(expandedTip === post.id ? null : post.id)}
                >
                  <Ionicons name="bulb-outline" size={14} color="#10B981" />
                  <Text style={styles.tipLabel}>Insider Tip</Text>
                  <Ionicons name={expandedTip === post.id ? 'chevron-up' : 'chevron-down'} size={14} color="#10B981" />
                </TouchableOpacity>
              )}
              {post.tip && expandedTip === post.id && (
                <Text style={styles.tipBody}>{post.tip}</Text>
              )}

              {/* Tags */}
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tagsRow}>
                {post.tags.map(tag => (
                  <TouchableOpacity key={tag} style={styles.tag} onPress={() => setSearch(tag)}>
                    <Text style={styles.tagText}>#{tag}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {/* Actions */}
              <View style={styles.actions}>
                <TouchableOpacity style={styles.actionBtn} onPress={() => toggleLike(post.id)}>
                  <Ionicons name={post.liked ? 'heart' : 'heart-outline'} size={20} color={post.liked ? '#EF4444' : theme.textSub} />
                  <Text style={[styles.actionCount, post.liked && { color: '#EF4444' }]}>{post.likes}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionBtn} onPress={() => showToast('Comments coming soon', 'info')}>
                  <Ionicons name="chatbubble-outline" size={20} color={theme.textSub} />
                  <Text style={styles.actionCount}>{post.comments}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionBtn} onPress={() => toggleSave(post.id)}>
                  <Ionicons name={post.saved ? 'bookmark' : 'bookmark-outline'} size={20} color={post.saved ? '#0066CC' : theme.textSub} />
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionBtn} onPress={() => showToast('Share link copied', 'success')}>
                  <Ionicons name="share-outline" size={20} color={theme.textSub} />
                </TouchableOpacity>
              </View>
            </View>
          );
        })}
        <View style={{ height: 40 }} />
      </ScrollView>

      {/* New Post Modal */}
      <Modal visible={postModal} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setPostModal(false)}>
        <SafeAreaView style={styles.modal}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setPostModal(false)}>
              <Ionicons name="close" size={24} color={theme.text} />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Share with Community</Text>
            <View style={{ width: 24 }} />
          </View>
          <ScrollView contentContainerStyle={styles.modalBody}>
            <Text style={styles.fieldLabel}>Category</Text>
            <View style={styles.catRow}>
              {(['tip', 'photo', 'review', 'question'] as const).map(c => {
                const cfg = CATEGORY_CONFIG[c];
                return (
                  <TouchableOpacity
                    key={c}
                    style={[styles.catChip, newCategory === c && { backgroundColor: cfg.bg, borderColor: cfg.color }]}
                    onPress={() => setNewCategory(c)}
                  >
                    <Ionicons name={cfg.icon as any} size={14} color={newCategory === c ? cfg.color : theme.textSub} />
                    <Text style={[styles.catChipText, newCategory === c && { color: cfg.color }]}>{cfg.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.fieldLabel}>Location</Text>
            <TextInput
              style={styles.fieldInput} value={newLocation} onChangeText={setNewLocation}
              placeholder="e.g. Santorini, Greece"
              placeholderTextColor={theme.placeholder}
            />

            <Text style={styles.fieldLabel}>Your post</Text>
            <TextInput
              style={[styles.fieldInput, styles.captionInput]}
              value={newCaption} onChangeText={setNewCaption}
              placeholder="Share a tip, photo caption, review, or question…"
              placeholderTextColor={theme.placeholder}
              multiline numberOfLines={5}
            />

            <Text style={styles.fieldLabel}>Tags (comma-separated)</Text>
            <TextInput
              style={styles.fieldInput} value={newTags} onChangeText={setNewTags}
              placeholder="e.g. Greece, Hidden Gem, Solo Travel"
              placeholderTextColor={theme.placeholder}
            />

            <TouchableOpacity style={styles.postBtn} onPress={submitPost} disabled={posting}>
              {posting
                ? <ActivityIndicator color="white" size="small" />
                : <Text style={styles.postBtnText}>Share Post</Text>
              }
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

function createStyles(t: ThemeColors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: t.background },
    header: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: t.border,
    },
    backBtn: { width: 36, height: 36, justifyContent: 'center' },
    headerTitle: { fontSize: 17, fontWeight: '700', color: t.text },
    newPostBtn: { width: 36, height: 36, justifyContent: 'center', alignItems: 'flex-end' },
    searchBar: {
      flexDirection: 'row', alignItems: 'center', gap: 8,
      backgroundColor: t.card, borderBottomWidth: 1, borderBottomColor: t.border,
      paddingHorizontal: 16, paddingVertical: 10,
    },
    searchInput: { flex: 1, fontSize: 14, color: t.text },
    filterRow: { borderBottomWidth: 1, borderBottomColor: t.border, paddingVertical: 8, paddingHorizontal: 12 },
    filterChip: {
      paddingHorizontal: 14, paddingVertical: 6, borderRadius: 16,
      backgroundColor: t.card, borderWidth: 1, borderColor: t.border, marginRight: 8,
    },
    filterChipActive: { backgroundColor: '#0066CC', borderColor: '#0066CC' },
    filterText: { fontSize: 13, fontWeight: '600', color: t.textSub },
    filterTextActive: { color: 'white' },
    body: { padding: 12 },
    count: { fontSize: 12, color: t.textSub, marginBottom: 10 },
    postCard: {
      backgroundColor: t.card, borderRadius: 16, padding: 14, marginBottom: 12,
      borderWidth: 1, borderColor: t.border,
    },
    postHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 10 },
    avatarWrap: {
      width: 38, height: 38, borderRadius: 19,
      backgroundColor: '#EFF6FF', justifyContent: 'center', alignItems: 'center',
    },
    avatarText: { fontSize: 20 },
    postMeta: { flex: 1 },
    postAuthor: { fontSize: 14, fontWeight: '700', color: t.text },
    postLocRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
    postCountry: { fontSize: 13 },
    postLocation: { fontSize: 12, color: t.textSub, fontWeight: '600' },
    postTime: { fontSize: 11, color: t.textMuted },
    catBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 8, paddingHorizontal: 7, paddingVertical: 3 },
    catBadgeText: { fontSize: 11, fontWeight: '700' },
    caption: { fontSize: 14, color: t.text, lineHeight: 22, marginBottom: 10 },
    tipBox: {
      flexDirection: 'row', alignItems: 'center', gap: 6,
      backgroundColor: '#F0FDF4', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6,
      marginBottom: 6, alignSelf: 'flex-start',
    },
    tipLabel: { fontSize: 12, fontWeight: '700', color: '#10B981', flex: 1 },
    tipBody: { fontSize: 13, color: t.text, lineHeight: 19, backgroundColor: '#F0FDF4', borderRadius: 8, padding: 10, marginBottom: 8 },
    tagsRow: { marginBottom: 10 },
    tag: { backgroundColor: '#EFF6FF', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, marginRight: 6 },
    tagText: { fontSize: 12, color: '#0066CC', fontWeight: '600' },
    actions: { flexDirection: 'row', alignItems: 'center', gap: 20, paddingTop: 10, borderTopWidth: 1, borderTopColor: t.border },
    actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    actionCount: { fontSize: 13, color: t.textSub, fontWeight: '600' },
    modal: { flex: 1, backgroundColor: t.background },
    modalHeader: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      padding: 16, borderBottomWidth: 1, borderBottomColor: t.border,
    },
    modalTitle: { fontSize: 17, fontWeight: '700', color: t.text },
    modalBody: { padding: 16 },
    fieldLabel: { fontSize: 13, fontWeight: '600', color: t.textSub, marginBottom: 8, marginTop: 14 },
    fieldInput: {
      backgroundColor: t.card, borderRadius: 12, borderWidth: 1, borderColor: t.border,
      paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: t.text,
    },
    captionInput: { minHeight: 120, textAlignVertical: 'top' },
    catRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
    catChip: {
      flexDirection: 'row', alignItems: 'center', gap: 5,
      paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10,
      backgroundColor: t.card, borderWidth: 1, borderColor: t.border,
    },
    catChipText: { fontSize: 13, fontWeight: '600', color: t.textSub },
    postBtn: { backgroundColor: '#0066CC', borderRadius: 14, padding: 16, alignItems: 'center', marginTop: 24 },
    postBtnText: { color: 'white', fontWeight: '700', fontSize: 16 },
  });
}
