'use client';

import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, Bell, Bookmark, Check, ChevronDown, ChevronLeft, ChevronRight, Clapperboard, Compass, Grid2X2, Heart, Home, Image as ImageIcon, Link as LinkIcon, LogOut, Menu, MessageCircle, MoreHorizontal, Play, Plus, Repeat2, Search, Send, Settings2, Sparkles, Users, UserRound, Volume2, VolumeX, X, Zap } from 'lucide-react';
import { useSocial } from '@/lib/store';
import Avatar from '@/components/Avatar';
import PostCover from '@/components/PostCover';
import FeedGrid from '@/components/Feed';
import AccountMenu from '@/components/AccountMenu';
import BrandMark from '@/components/BrandMark';
import ProductPreview from '@/components/ProductPreview';
import ContentShowcase from '@/components/ContentShowcase';
import DiscoveryTopics from '@/components/DiscoveryTopics';
import RelatedStories from '@/components/RelatedStories';
import SavedLibrary from '@/components/SavedLibrary';
import VideoPlayer from '@/components/VideoPlayer';
import type { Creator, Post } from '@/lib/model';
import { sitePath } from '@/lib/navigation';
import { matchesCreator, matchesPost } from '@/lib/search';
import { AuthDialog, CreateDialog, Dialog, EditProfileDialog, NewBoardDialog, PasswordRecoveryDialog, ShareDialog, useModalPanel } from '@/components/Dialogs';

type View = 'feed' | 'explore' | 'shorts' | 'boards' | 'messages' | 'profile';
type Popup = 'create' | 'edit' | 'auth' | 'board' | null;
type SearchResultType = 'all' | 'posts' | 'people';
const navItems = [
  { id: 'feed' as View, label: 'For you', icon: Home },
  { id: 'explore' as View, label: 'Explore', icon: Compass },
  { id: 'shorts' as View, label: 'Shorts', icon: Clapperboard },
  { id: 'boards' as View, label: 'Collections', icon: Bookmark },
  { id: 'messages' as View, label: 'Messages', icon: MessageCircle },
];
const number = (n: number) => new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
const date = (s: string) => new Date(s).toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' });



export default function TurboWatch() {
  const social = useSocial();
  const { posts, creators, user, boards, conversations, likedIds, savedIds, followingIds, repostedIds, notifications: communityActivity, mode, loading, error } = social;
  const [view, setView] = useState<View>('feed');
  const [category, setCategory] = useState('All');
  const [mediaFilter, setMediaFilter] = useState<'all' | 'image' | 'video'>('all');
  const [sortOrder, setSortOrder] = useState<'recommended' | 'newest' | 'liked'>('recommended');
  const [search, setSearch] = useState('');
  const [resultType, setResultType] = useState<SearchResultType>('all');
  const [feedSource, setFeedSource] = useState<'discover' | 'following'>('discover');
  const [popup, setPopup] = useState<Popup>(null);
  const [authTab, setAuthTab] = useState<'signin' | 'signup' | 'reset'>('signin');
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [sharePost, setSharePost] = useState<Post | null>(null);
  const [creatorId, setCreatorId] = useState<string | null>(null);
  const [boardId, setBoardId] = useState<string | null>(null);
  const [librarySection, setLibrarySection] = useState<'collections' | 'saved'>('collections');
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [notifications, setNotifications] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [toast, setToast] = useState('');
  const [authLinkError, setAuthLinkError] = useState('');
  const [profileTab, setProfileTab] = useState('Posts');
  const [selectedShortId, setSelectedShortId] = useState<string | null>(null);
  const [muted, setMuted] = useState(true);
  const [activity, setActivity] = useState<string[]>([]);
  const searchRef = useRef<HTMLInputElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const sidebarRef = useRef<HTMLElement>(null);
  const sidebarBackdropRef = useRef<HTMLDivElement>(null);
  const focusNavigationDestination = useRef(false);
  const shortSwipeStart = useRef<{ x: number; y: number } | null>(null);
  const previousOwner = useRef<string | null>(null);

  useModalPanel(sidebarRef, sidebarBackdropRef, mobileMenu, () => setMobileMenu(false), true);
  useEffect(() => {
    if (!mobileMenu && focusNavigationDestination.current) {
      focusNavigationDestination.current = false;
      mainRef.current?.focus({ preventScroll: true });
    }
  }, [mobileMenu]);
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 601px)');
    const closeOnDesktop = () => { if (desktop.matches) setMobileMenu(false); };
    desktop.addEventListener('change', closeOnDesktop);
    return () => desktop.removeEventListener('change', closeOnDesktop);
  }, []);

  useEffect(() => {
    const readURL = () => {
      const params = new URLSearchParams(window.location.search);
      const next = params.get('view');
      setView(navItems.some(n => n.id === next) || next === 'profile' ? next as View : 'feed');
      setSelectedPostId(params.get('post'));
      setCreatorId(params.get('creator'));
      setBoardId(params.get('board'));
      setLibrarySection(params.get('library') === 'saved' ? 'saved' : 'collections');
      setFeedSource(params.get('following') === '1' ? 'following' : 'discover');
      setSearch(params.get('q') || '');
      setResultType(params.get('q')?.trim() && params.get('results') === 'people' ? 'people' : params.get('q')?.trim() && params.get('results') === 'posts' ? 'posts' : 'all');
      setCategory(params.get('category') || 'All');
      setMediaFilter(params.get('media') === 'image' ? 'image' : params.get('media') === 'video' ? 'video' : 'all');
      setSortOrder(params.get('sort') === 'newest' ? 'newest' : params.get('sort') === 'liked' ? 'liked' : 'recommended');
      setProfileTab('Posts');
      const callback = new URLSearchParams(window.location.hash.slice(1));
      if (params.get('auth') !== 'recovery' && (callback.has('error') || callback.has('error_code') || params.has('error'))) {
        setAuthLinkError('Your email confirmation link has expired or is invalid. If you already confirmed your email, sign in. Otherwise, request a fresh confirmation email from the sign-in form.');
      }
    };
    readURL();
    window.addEventListener('popstate', readURL);
    const keyboard = (e: KeyboardEvent) => {
      if (e.key === '/' && !(e.target instanceof HTMLElement && (e.target.isContentEditable || e.target.closest('input, textarea, select, [role="dialog"]')))) { e.preventDefault(); searchRef.current?.focus(); }
    };
    window.addEventListener('keydown', keyboard);
    return () => { window.removeEventListener('popstate', readURL); window.removeEventListener('keydown', keyboard); };
  }, []);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    const owner = user ? `${mode}:${user.id}` : null;
    if (previousOwner.current !== owner) {
      setActivity([]); setToast(''); setNotifications(false); setProfileTab('Posts');
      setConversationId(null);
      if (previousOwner.current) {
        // A deliberate preview → sign-in transition opens account access in
        // this render. Preserve it while clearing dialogs owned by a real
        // account when that account signs out or changes.
        if (previousOwner.current.startsWith(`${mode}:`)) setPopup(null);
        else setPopup(current => current === 'auth' ? current : null);
        setSharePost(null);
        setBoardId(null); setLibrarySection('collections');
      }
    }
    previousOwner.current = owner;
  }, [user?.id, mode]);
  useEffect(() => {
    if (social.notice) { setToast(social.notice); social.clearNotice(); }
  }, [social.notice]);
  useEffect(() => {
    if (social.recoveryRequested) { setPopup(null); setSelectedPostId(null); setSharePost(null); setNotifications(false); }
  }, [social.recoveryRequested]);

  function switchCommunityMode(demo: boolean) {
    window.history.pushState({}, '', demo ? '/?demo=1' : '/');
    setView('feed'); setCategory('All'); setMediaFilter('all'); setSortOrder('recommended'); setSearch(''); setResultType('all'); setFeedSource('discover'); setCreatorId(null); setBoardId(null); setLibrarySection('collections');
    setConversationId(null); setSelectedPostId(null); setSharePost(null); setPopup(null); setNotifications(false); setActivity([]);
    social.setDemoMode(demo);
  }
  function openSamplePreview(postId?: string) {
    switchCommunityMode(true);
    if (postId) {
      setSelectedPostId(postId);
      const url = new URL(window.location.href);
      url.searchParams.set('post', postId);
      window.history.replaceState({}, '', url);
    }
  }
  function notify(message: string) { setToast(message); setActivity(prev => [message, ...prev].slice(0, 8)); }
  function dismissAuthLinkError() {
    setAuthLinkError('');
    const url = new URL(window.location.href);
    for (const key of ['error', 'error_code', 'error_description']) url.searchParams.delete(key);
    const hash = new URLSearchParams(url.hash.slice(1));
    for (const key of ['error', 'error_code', 'error_description']) hash.delete(key);
    url.hash = hash.size ? hash.toString() : '';
    window.history.replaceState({}, '', url);
  }
  function updateSearch(value: string, targetView?: View) {
    const nextView = targetView || (['feed', 'explore'].includes(view) ? view : 'explore');
    setSearch(value); setView(nextView); setCategory('All'); setCreatorId(null); setBoardId(null);
    const url = new URL(window.location.href);
    if (value.trim()) url.searchParams.set('q', value); else url.searchParams.delete('q');
    if (value.trim() && resultType !== 'all') url.searchParams.set('results', resultType); else url.searchParams.delete('results');
    if (!value.trim()) setResultType('all');
    if (nextView === 'feed') url.searchParams.delete('view'); else url.searchParams.set('view', nextView);
    url.searchParams.delete('creator');
    url.searchParams.delete('category');
    url.searchParams.delete('board'); url.searchParams.delete('library');
    if (!['feed', 'explore'].includes(view) || targetView) { setFeedSource('discover'); url.searchParams.delete('following'); }
    window.history.replaceState({}, '', url);
  }
  function updateFeedSource(value: 'discover' | 'following') {
    setFeedSource(value);
    const url = new URL(window.location.href);
    if (value === 'following') url.searchParams.set('following', '1'); else url.searchParams.delete('following');
    window.history.pushState({}, '', url);
  }
  function openLibrary(section: 'collections' | 'saved', id: string | null = null) {
    if (mobileMenu) focusNavigationDestination.current = true;
    setView('boards'); setLibrarySection(section); setBoardId(id); setSearch(''); setResultType('all');
    setCategory('All'); setMediaFilter('all'); setSortOrder('recommended'); setFeedSource('discover');
    setCreatorId(null); setMobileMenu(false); setNotifications(false); setSelectedPostId(null);
    window.history.pushState({}, '', sitePath({ view: 'boards', library: section === 'saved' ? 'saved' : undefined, board: id || undefined }, window.location.search));
    if (view !== 'boards' || boardId !== id) {
      window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
      mainRef.current?.focus({ preventScroll: true });
    }
  }
  function updateResultType(value: SearchResultType) {
    setResultType(value);
    const url = new URL(window.location.href);
    if (value === 'all') url.searchParams.delete('results'); else url.searchParams.set('results', value);
    window.history.pushState({}, '', url);
  }
  function clearDiscoveryFilters() {
    setCategory('All'); setMediaFilter('all'); setSortOrder('recommended');
    const url = new URL(window.location.href);
    for (const key of ['category', 'media', 'sort']) url.searchParams.delete(key);
    window.history.pushState({}, '', url);
    if (search.trim()) searchRef.current?.focus({ preventScroll: true });
  }
  function exploreTopic(value: string) {
    updateDiscovery('category', value);
    const section = document.getElementById('discovery-feed');
    section?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
    section?.focus({ preventScroll: true });
  }
  function updateDiscovery(key: 'category' | 'media' | 'sort', value: string) {
    const url = new URL(window.location.href);
    if (value === 'All' || value === 'all' || value === 'recommended') url.searchParams.delete(key); else url.searchParams.set(key, value);
    window.history.pushState({}, '', url);
    if (key === 'category') setCategory(value);
    if (key === 'media') setMediaFilter(value as 'all' | 'image' | 'video');
    if (key === 'sort') setSortOrder(value as 'recommended' | 'newest' | 'liked');
  }
  async function action(run: () => Promise<unknown>, success?: string) {
    if (!user) { setPopup('auth'); return; }
    try { await run(); if (success) notify(success); } catch (e) { if (e instanceof Error && e.name === 'AbortError') return; setToast(e instanceof Error ? e.message : 'Something went wrong. Please try again.'); }
  }
  function navigate(next: View) {
    if (mobileMenu) focusNavigationDestination.current = true;
    setView(next); setCategory('All'); setMediaFilter('all'); setSortOrder('recommended'); setSearch(''); setResultType('all'); setFeedSource('discover'); setBoardId(null); setLibrarySection('collections'); setCreatorId(null); setMobileMenu(false); setNotifications(false); setSelectedPostId(null);
    window.history.pushState({}, '', sitePath(next === 'feed' ? {} : { view: next }, window.location.search));
    window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    mainRef.current?.focus({ preventScroll: true });
  }
  function openProfile(id: string) {
    setView('profile'); setCreatorId(id); setProfileTab('Posts'); setSearch(''); setResultType('all'); setSelectedPostId(null);
    window.history.pushState({}, '', sitePath({ view: 'profile', creator: id }, window.location.search));
    window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }
  function openPost(post: Post) { setSelectedPostId(post.id); const url = new URL(window.location.href); url.searchParams.set('post', post.id); window.history.pushState({}, '', url); }
  function closePost() { setSelectedPostId(null); const url = new URL(window.location.href); url.searchParams.delete('post'); window.history.replaceState({}, '', url); }
  function openMessage(id: string) {
    if (!user) { setPopup('auth'); return; }
    navigate('messages'); setConversationId(id);
    void social.markConversationRead(id).catch(() => {});
  }
  const findCreator = (id: string) => creators.find(c => c.id === id) || (user?.id === id ? user : undefined);
  const selectedPost = posts.find(p => p.id === selectedPostId);
  const unread = conversations.reduce((count, c) => count + c.unread, 0);
  const unreadActivity = communityActivity.filter(item => !item.read).length;
  const categories = ['All', ...Array.from(new Set(posts.map(p => p.category)))];
  const query = search.trim();
  const hasDiscoveryFilters = category !== 'All' || mediaFilter !== 'all' || sortOrder !== 'recommended';
  const sourcePosts = feedSource === 'following' ? posts.filter(post => !!user && followingIds.includes(post.creatorId)) : posts;
  const filtered = sourcePosts.filter(p => (category === 'All' || p.category === category) && (mediaFilter === 'all' || p.mediaType === mediaFilter) && matchesPost(p, findCreator(p.creatorId), query));
  if (sortOrder === 'newest') filtered.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  if (sortOrder === 'liked') filtered.sort((a, b) => b.likes - a.likes || Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const matchingCreators = query ? creators.filter(person => matchesCreator(person, query)) : creators.filter(person => person.id !== user?.id);
  const shorts = useMemo(() => posts.filter(p => p.mediaType === 'video'), [posts]);
  const short = shorts.find(post => post.id === selectedShortId) || shorts[0];
  const shortIndex = Math.max(0, shorts.findIndex(post => post.id === short?.id));
  const shortCovered = Boolean(mobileMenu || popup || selectedPostId || sharePost || social.recoveryRequested);
  useEffect(() => {
    if (!shorts.some(post => post.id === selectedShortId)) setSelectedShortId(shorts[0]?.id || null);
  }, [shorts, selectedShortId]);
  function stepShort(direction: number) {
    setSelectedShortId(current => {
      const index = Math.max(0, shorts.findIndex(post => post.id === current));
      return shorts[(index + direction + shorts.length) % shorts.length]?.id || null;
    });
  }
  useEffect(() => {
    if (view !== 'shorts' || !shorts.length || shortCovered) return;
    const keyboard = (event: KeyboardEvent) => {
      const target = event.target;
      if (!(target instanceof HTMLElement) || (target !== document.body && !mainRef.current?.contains(target))) return;
      if (target.isContentEditable || target.closest('input, textarea, select, video')) return;
      if (['ArrowDown', 'ArrowRight'].includes(event.key)) {
        event.preventDefault(); stepShort(1);
      } else if (['ArrowUp', 'ArrowLeft'].includes(event.key)) {
        event.preventDefault(); stepShort(-1);
      }
    };
    window.addEventListener('keydown', keyboard);
    return () => window.removeEventListener('keydown', keyboard);
  }, [view, shorts, shortCovered]);

  const profile = creatorId ? findCreator(creatorId) : user;
  const isOwnProfile = !!profile && user?.id === profile.id;
  const profilePosts = profile ? profileTab === 'Saved' && isOwnProfile ? posts.filter(p => savedIds.includes(p.id)) : profileTab === 'Reposts' ? posts.filter(p => (isOwnProfile ? repostedIds : social.publicReposts[profile.id] || []).includes(p.id)) : posts.filter(p => p.creatorId === profile.id) : [];
  const showProductPreview = mode === 'live' && social.authReady && !social.hasSession && view === 'feed' && feedSource === 'discover' && !query && category === 'All' && mediaFilter === 'all' && sortOrder === 'recommended';

  const feedActions = { onOpen: openPost, onProfile: openProfile, onShare: setSharePost, action, onExplore: () => navigate('feed') };

  return <div className="app-shell">
    <a className="skip-link" href="#main-content">Skip to content</a>
    <div className={`sidebar-container${mobileMenu ? ' is-open' : ''}`} ref={sidebarBackdropRef}>
    {mobileMenu && <button className="sidebar-scrim" tabIndex={-1} onClick={() => setMobileMenu(false)} aria-label="Dismiss navigation backdrop" />}
    <aside className={`sidebar ${mobileMenu ? 'mobile-open' : ''}`} ref={sidebarRef} id="site-navigation" role={mobileMenu ? 'dialog' : undefined} aria-label={mobileMenu ? 'Navigation' : undefined} tabIndex={-1}>
      <button className="icon-button sidebar-close" aria-label="Close navigation" onClick={() => setMobileMenu(false)}><X size={21} /></button>
      <button className="brand" onClick={() => navigate('feed')} aria-label="TurboWatch home"><BrandMark /></button>
      <span className="nav-label">YOUR CURIOSITY, COLLECTED</span>
      <nav aria-label="Main navigation">{navItems.map(({ id, label, icon: Icon }) => <button key={id} className={`nav-item ${view === id ? 'active' : ''}`} onClick={() => navigate(id)} aria-current={view === id ? 'page' : undefined}><Icon size={20} fill={view === id && id === 'feed' ? 'currentColor' : 'none'} strokeWidth={1.8} /><span>{label}</span>{id === 'messages' && unread > 0 && <span className="unread-badge">{unread}</span>}{id === 'feed' && <span className="active-dot" />}</button>)}</nav>
      <div className="sidebar-divider" />
      <div className="nav-label nav-label-row">YOUR SPACE<button aria-label="New collection" onClick={() => user ? setPopup('board') : setPopup('auth')}><Plus size={15} /></button></div>
      <button className={`nav-item ${view === 'profile' ? 'active' : ''}`} onClick={() => { navigate('profile'); setProfileTab('Posts'); }}><UserRound size={20} strokeWidth={1.8} /><span>My profile</span></button>
      {boards.slice(0, 3).map((board, i) => <button className="sidebar-board" key={board.id} onClick={() => openLibrary('collections', board.id)}><span className={`board-dot dot-${i}`} /><span>{board.name}</span><span>{board.postIds.length}</span></button>)}
      <div className="sidebar-inspiration"><Sparkles size={21} /><p>Good things happen<br />when you get curious.</p><button onClick={() => navigate('explore')}>Find your inspiration <ArrowUpRight size={15} /></button><span className="inspiration-ring" /></div>
      <div className="sidebar-bottom"><button className="account-button" onClick={() => user ? navigate('profile') : setPopup('auth')}><Avatar person={user} /><span><strong>{user?.name || 'Join the community'}</strong><small>{mode === 'demo' ? 'Local demo · Explore freely' : user ? `@${user.username}` : 'Sign in or create an account'}</small></span><MoreHorizontal size={18} /></button></div>
    </aside>
    </div>

    <div className="workspace">
      <header className="topbar"><div className="topbar-left"><button className="icon-button mobile-menu-toggle" aria-label="Open navigation" aria-expanded={mobileMenu} aria-controls="site-navigation" onClick={() => setMobileMenu(true)}><Menu size={23} /></button><span className="breadcrumb">Discover <ChevronRight size={13} /><strong>{view === 'feed' ? 'For you' : view === 'boards' ? 'Collections' : navItems.find(n => n.id === view)?.label || 'My profile'}</strong></span></div><div className="search-field"><Search size={18} /><input ref={searchRef} aria-label="Search TurboWatch" placeholder="Search posts, people, @names, #tags" value={search} onChange={e => updateSearch(e.target.value)} />{search ? <button aria-label="Clear search" onClick={() => updateSearch('')}><X size={15} /></button> : <kbd>/</kbd>}</div><div className="topbar-actions">{mode === 'demo' && <button className="demo-switch active" aria-label="Exit demo" onClick={() => switchCommunityMode(false)}><ArrowRight size={13} /><span>Exit demo</span></button>}{mode === 'live' && social.authReady && !social.hasSession && <button className="secondary-button sign-in-button" onClick={() => setPopup('auth')}>Sign in</button>}<div className="activity-wrapper"><button className={`icon-button notification-button ${notifications ? 'selected' : ''}`} aria-label="Activity" onClick={() => { const opening = !notifications; setNotifications(opening); if (opening) social.markNotificationsRead(); }} aria-expanded={notifications}><Bell size={20} />{unreadActivity > 0 && <span />}</button>{notifications && <div className="activity-panel"><div className="activity-heading"><strong>Your activity</strong><button className="icon-button" aria-label="Close activity" onClick={() => setNotifications(false)}><X size={16} /></button></div>{communityActivity.length ? communityActivity.slice(0, 20).map(item => <button className="activity-item activity-notification" key={item.id} onClick={() => { setNotifications(false); const post = posts.find(post => post.id === item.postId); if (post) openPost(post); else openProfile(item.creatorId); }}><Avatar person={findCreator(item.creatorId)} size="small" /><p><strong>{findCreator(item.creatorId)?.name || 'A creator'}</strong> {item.text}<time>{new Date(item.createdAt).toLocaleDateString('en', { month: 'short', day: 'numeric' })}</time></p></button>) : <p className="activity-empty">You’re all caught up. Likes, comments, reposts, and new followers will appear here.</p>}{activity.length > 0 && <><small>Your recent activity</small>{activity.slice(0, 4).map((text, index) => <div className="activity-item" key={`${text}-${index}`}><span><Check size={14} /></span><p>{text}</p></div>)}</>}<small>{mode === 'demo' ? 'Fictional demo community · saved in this browser' : 'Updates from your community'}</small></div>}</div><button className="primary-button create-button" aria-label="Create" onClick={() => user ? setPopup('create') : setPopup('auth')}><Plus size={18} /><span>Create</span></button>{mode === 'live' && social.hasSession ? <AccountMenu onProfile={() => navigate('profile')} onSignedOut={() => { navigate('feed'); setToast('You’re signed out.'); }} /> : mode === 'demo' ? <Avatar person={user} size="topbar-avatar" onClick={() => navigate('profile')} /> : !social.authReady ? <span className="account-session-status" role="status">Checking account…</span> : null}</div></header>

      <main id="main-content" className={`main-content view-${view}`} tabIndex={-1} ref={mainRef}>
        {authLinkError && <div className="error-banner" role="alert"><div className="error-content"><p>{authLinkError}</p></div><div className="error-actions"><button className="retry-button" onClick={() => { if (mode === 'demo') switchCommunityMode(false); setPopup('auth'); }}>Sign in</button><button aria-label="Dismiss confirmation error" onClick={dismissAuthLinkError}><X size={17} /></button></div></div>}
        {error && <div className="error-banner" role="alert">
          <div className="error-content">
            <p>{error}</p>
            {mode === 'live' && social.backendConfigured && <a href="https://github.com/TurboTwitch0/TurboWatch/blob/main/supabase/SETUP.md" target="_blank" rel="noopener noreferrer">
              Database setup instructions <ArrowUpRight size={13} />
            </a>}
          </div>
          <div className="error-actions">
            {mode === 'live' && !social.backendConfigured
              ? <button className="retry-button" onClick={() => setPopup('auth')}>View details</button>
              : <button className="retry-button" onClick={() => void social.refreshCommunity().catch(() => {})}>Try again</button>}
            <button aria-label="Dismiss error" onClick={social.clearError}><X size={17} /></button>
          </div>
        </div>}
        {mode === 'demo' && <div className="welcome-banner demo-welcome"><span><Sparkles size={15} />Sample preview · Alex Carter is fictional. To publish to everyone, sign in to your own account.</span><button onClick={() => { switchCommunityMode(false); setPopup('auth'); }}>Sign in to real account <ArrowRight size={15} /></button></div>}
        {mode === 'live' && social.backendConfigured && !user && !showProductPreview && <div className="welcome-banner"><span>Find your people. Share your perspective.</span><button onClick={() => setPopup('auth')}>Join TurboWatch <ArrowRight size={15} /></button></div>}

        {(view === 'feed' || view === 'explore') && <>
          {showProductPreview && <ProductPreview posts={posts} onJoin={() => setPopup('auth')} onPreview={openSamplePreview} onOpenPost={openPost} primaryLabel="Sign in to share" />}
          {!showProductPreview && <section className="page-intro"><div><p className="eyebrow"><span />{view === 'feed' ? 'GOOD FINDS. FRESH PERSPECTIVES.' : 'FOLLOW YOUR CURIOSITY'}</p><h1>{search ? <>Results for <em>“{search}”</em></> : view === 'feed' ? <>Stay curious<span className="coral-text">.</span></> : <>There’s a whole world<br className="desktop-break" /> out there<span className="coral-text">.</span></>}</h1><p className="intro-description">{search ? `${filtered.length} ${filtered.length === 1 ? 'post' : 'posts'} · ${matchingCreators.length} ${matchingCreators.length === 1 ? 'person' : 'people'}` : view === 'feed' ? 'Things you love. People you haven’t met. Ideas worth keeping.' : 'Fresh perspectives, unexpected finds, and your next favorite creator.'}</p></div><div className="intro-side"><span className="little-orbit"><Sparkles size={17} /></span><span>A little scrolling.<br /><strong>A lot of possibility.</strong></span></div></section>}

          <div className="feed-source-bar"><div className="feed-source-control" role="group" aria-label="Feed source"><button aria-pressed={feedSource === 'discover'} onClick={() => updateFeedSource('discover')}><Compass size={17} aria-hidden="true" />Discover</button><button aria-pressed={feedSource === 'following'} onClick={() => updateFeedSource('following')}><Users size={17} aria-hidden="true" />Following</button></div><p>{feedSource === 'following' ? 'Posts from the people you choose to follow.' : 'Fresh perspectives from across the community.'}</p></div>

          {!showProductPreview && !search && category === 'All' && mediaFilter === 'all' && sortOrder === 'recommended' && view === 'feed' && sourcePosts.length > 0 && <ContentShowcase items={sourcePosts} onOpen={openPost} sample={mode === 'demo'} title="A closer look." />}

          {query && <div className="search-result-controls" role="group" aria-label="Search result type">
            {([{ value: 'all', label: 'All results', icon: Grid2X2, count: filtered.length + matchingCreators.length }, { value: 'posts', label: 'Posts', icon: ImageIcon, count: filtered.length }, { value: 'people', label: 'People', icon: Users, count: matchingCreators.length }] as const).map(({ value, label, icon: Icon, count }) => <button key={value} aria-pressed={resultType === value} onClick={() => updateResultType(value)}><Icon size={16} aria-hidden="true" />{label}<span>{count}</span></button>)}
          </div>}
          {view === 'explore' && !query && <DiscoveryTopics items={sourcePosts} onSelect={exploreTopic} />}
          {query && resultType === 'people' && loading && <div className="loading-state" role="status"><span className="loading-orbit" aria-hidden="true" /><span>Looking for your people…</span></div>}
          {query && resultType === 'people' && !matchingCreators.length && !loading && <Empty icon={<Users />} title="No people found." description="Try a name or @username, or look through all results." action={<button className="secondary-button" onClick={() => updateResultType('all')}>See all results <ArrowRight size={16} /></button>} />}
          {((view === 'explore' && !query) || (query && resultType !== 'posts' && matchingCreators.length > 0)) && <section className="creator-discovery" aria-label={query ? 'People search results' : 'Discover people'}><div className="section-heading"><h2>{query ? 'People' : 'People with a point of view'}</h2><span>Go on, find your people <Users size={16} /></span></div><div className="creator-strip">{matchingCreators.map(person => <div className="creator-chip" key={person.id}><Avatar person={person} size="medium" onClick={() => openProfile(person.id)} /><button className="creator-name" onClick={() => openProfile(person.id)}><strong>{person.name}</strong><small>@{person.username}</small></button>{person.id !== user?.id && <button className={`follow-mini ${followingIds.includes(person.id) ? 'following' : ''}`} aria-label={`${followingIds.includes(person.id) ? 'Unfollow' : 'Follow'} ${person.name}`} onClick={() => void action(() => social.toggleFollow(person.id), followingIds.includes(person.id) ? `Unfollowed ${person.name}` : `Following ${person.name}`)}>{followingIds.includes(person.id) ? <Check size={16} /> : <Plus size={16} />}</button>}</div>)}</div></section>}
          {(!query || resultType !== 'people') && <section id="discovery-feed" className="feed-section" aria-label="Discovery feed" tabIndex={-1}><div className="section-heading"><h2>{search ? 'Worth a closer look' : view === 'feed' ? 'Find your next good thing' : 'The inspiration is endless'}<span className="heading-dot">✦</span></h2><div className="feed-view-control"><span>{search ? `${filtered.length} results` : 'A little bit of everything'}</span><span className="icon-button selected" aria-label="Grid view"><Grid2X2 size={15} /></span><button className="icon-button" aria-label="Watch shorts" onClick={() => navigate('shorts')}><Clapperboard size={16} /></button></div></div><div className="discovery-controls"><div className="media-filter" role="group" aria-label="Post format">{([{ value: 'all', label: 'All posts', icon: Grid2X2 }, { value: 'image', label: 'Photos', icon: ImageIcon }, { value: 'video', label: 'Videos', icon: Clapperboard }] as const).map(({ value, label, icon: Icon }) => <button key={value} aria-pressed={mediaFilter === value} onClick={() => updateDiscovery('media', value)}><Icon size={16} />{label}</button>)}</div><label className="discovery-sort"><span>Sort by</span><select aria-label="Sort posts" value={sortOrder} onChange={event => updateDiscovery('sort', event.target.value)}><option value="recommended">Recommended</option><option value="newest">Newest</option><option value="liked">Most liked</option></select></label></div><div className="category-row" aria-label="Filter by category">{categories.map((cat, i) => <button key={cat} className={`category-pill ${category === cat ? 'active' : ''}`} aria-pressed={category === cat} onClick={() => updateDiscovery('category', cat)}>{i === 0 && <Sparkles size={13} />}{cat === 'All' ? 'For you' : cat}</button>)}<span className="category-tail">Just good stuff <ArrowDown size={12} /></span></div>{hasDiscoveryFilters && <div className="discovery-filter-summary"><span><Settings2 size={15} aria-hidden="true" />{category !== 'All' && <span>{category}</span>}{mediaFilter !== 'all' && <span>{mediaFilter === 'image' ? 'Photos' : 'Videos'}</span>}{sortOrder !== 'recommended' && <span>{sortOrder === 'newest' ? 'Newest first' : 'Most liked'}</span>}</span><button onClick={clearDiscoveryFilters}>Clear filters <X size={14} aria-hidden="true" /></button></div>}{loading ? <div className="loading-state" role="status" aria-live="polite"><span className="loading-orbit" aria-hidden="true" /><span>Finding your next favorite…</span></div> : feedSource === 'following' && !user ? <Empty icon={<Users />} title="Your people. Your feed." description="Sign in to follow creators and see their published posts together here." action={<button className="primary-button" onClick={() => setPopup('auth')}>Sign in to follow creators <ArrowRight size={16} /></button>} /> : feedSource === 'following' && !followingIds.length ? <Empty icon={<Users />} title="Make this feed yours." description="Follow a few creators you enjoy. Their posts will appear here as they share." action={<button className="primary-button" onClick={() => navigate('explore')}>Find creators <ArrowRight size={16} /></button>} /> : feedSource === 'following' && !sourcePosts.length && !query && !hasDiscoveryFilters ? <Empty icon={<Clapperboard />} title="Nothing from your people yet." description="No posts from the creators you follow are in the loaded feed. Explore a few new perspectives while you wait." action={<button className="secondary-button" onClick={() => updateFeedSource('discover')}>Discover posts <ArrowRight size={16} /></button>} /> : !posts.length && !query && mode === 'live' ? <Empty icon={<Users />} title={social.backendConfigured ? 'Your community starts here.' : 'The community is getting ready.'} description={social.backendConfigured ? 'Create your own account and publish the first post. Everyone who visits this site can discover it.' : 'The site owner is finishing setup. Accounts and community posts will be available once it’s complete.'} action={<button className="primary-button" onClick={() => setPopup(user ? 'create' : 'auth')}>{social.backendConfigured ? user ? 'Publish your first post' : 'Create an account' : 'View details'}<ArrowRight size={16} /></button>} /> : <FeedGrid {...feedActions} items={filtered} emptyTitle={query && matchingCreators.length ? 'No matching posts yet.' : undefined} emptyDescription={hasDiscoveryFilters ? 'No posts match these filters. Clear them to keep exploring with your search.' : undefined} emptyActionLabel={hasDiscoveryFilters ? 'Show matching posts' : undefined} onExplore={hasDiscoveryFilters ? clearDiscoveryFilters : feedActions.onExplore} />}</section>}
          <div className="feed-end"><span>✦</span><p>You’re right where the good stuff happens.</p><button onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })}>Back to top <ArrowUp size={14} /></button></div>
        </>}

        {view === 'shorts' && <><section className="page-intro compact"><div><p className="eyebrow"><span />SMALL STORIES. BIG ENERGY.</p><h1>A moment of <em>escape.</em></h1><p className="intro-description">One more? We get it. Make a little room for discovery.</p></div><span className="outline-tag"><Clapperboard size={15} /> SHORTS</span></section>{short ? <section className="shorts-stage"><div className="shorts-context"><span className="eyebrow">ON YOUR WATCHLIST</span><h2>{short.title}</h2><p>{short.description}</p><button className="creator-inline" onClick={() => openProfile(short.creatorId)}><Avatar person={findCreator(short.creatorId)} /><span><strong>{findCreator(short.creatorId)?.name}</strong><small>@{findCreator(short.creatorId)?.username}</small></span><ArrowUpRight size={16} /></button><div className="short-tags">{short.tags.map(t => <span key={t}>#{t}</span>)}</div><span className="shorts-counter">{String(shortIndex % shorts.length + 1).padStart(2, '0')} <span>/ {String(shorts.length).padStart(2, '0')}</span></span></div><div className="short-player" onTouchStart={event => {
            const touch = event.touches.length === 1 ? event.touches[0] : undefined;
            const bounds = event.currentTarget.getBoundingClientRect();
            const target = event.target;
            shortSwipeStart.current = touch && touch.clientY < bounds.bottom - 64 && !(target instanceof Element && target.closest('button, a')) ? { x: touch.clientX, y: touch.clientY } : null;
          }} onTouchCancel={() => { shortSwipeStart.current = null; }} onTouchEnd={event => {
            const start = shortSwipeStart.current; shortSwipeStart.current = null;
            const touch = event.changedTouches[0];
            if (!start || !touch) return;
            const dy = start.y - touch.clientY, dx = start.x - touch.clientX;
            if (Math.abs(dy) > 55 && Math.abs(dy) > Math.abs(dx) * 1.25) stepShort(dy > 0 ? 1 : -1);
          }}><VideoPlayer key={short.id} src={short.mediaUrl} poster={short.thumbnail} title={short.title} autoPlay loop muted={muted} variant="short" suspended={shortCovered} /><div className="short-player-top"><span><Zap size={15} fill="currentColor" /> turboshorts</span><button aria-label={muted ? 'Unmute video' : 'Mute video'} className="glass-button" onClick={() => setMuted(!muted)}>{muted ? <VolumeX size={18} /> : <Volume2 size={18} />}</button></div></div><div className="short-actions"><ActionRound label={likedIds.includes(short.id) ? 'Unlike video' : 'Like video'} active={likedIds.includes(short.id)} icon={<Heart fill={likedIds.includes(short.id) ? 'currentColor' : 'none'} />} text={number(short.likes)} onClick={() => void action(() => social.toggleLike(short.id))} /><ActionRound label="Comment on video" icon={<MessageCircle />} text="Discuss" onClick={() => openPost(short)} /><ActionRound label="Repost video" active={repostedIds.includes(short.id)} icon={<Repeat2 />} text="Repost" onClick={() => void action(() => social.toggleRepost(short.id), repostedIds.includes(short.id) ? 'Repost removed' : 'Reposted to your profile')} /><ActionRound label="Share video" icon={<ArrowUpRight />} text="Share" onClick={() => setSharePost(short)} /><div className="short-navigation" title="Swipe up or down, or use the arrow keys"><button className="icon-button" aria-label="Previous short" onClick={() => stepShort(-1)}><ArrowUp size={19} /></button><button className="icon-button" aria-label="Next short" onClick={() => stepShort(1)}><ArrowDown size={19} /></button><span className="shorts-hint">Swipe or use ↑ ↓</span></div></div></section> : <Empty icon={<Clapperboard />} title="Your next story starts here." description="Share the first video and give this space some energy." action={<button className="primary-button" onClick={() => setPopup(user ? 'create' : 'auth')}>Create a video <Plus size={16} /></button>} />}</>}

        {view === 'boards' && <SavedLibrary {...feedActions} key={`${mode}:${user?.id || 'guest'}`} activeBoardId={boardId} section={librarySection} onSection={section => openLibrary(section)} onBoard={id => openLibrary('collections', id)} onCreate={() => setPopup(user ? 'board' : 'auth')} onExplore={() => navigate('explore')} /> }

        {view === 'profile' && <>{profile ? <><section className="profile-cover"><div className="cover-shapes"><span /><span /><span /></div><span>ONE OF A KIND. ALL YOURS.</span><Sparkles size={38} strokeWidth={1} /></section><section className="profile-info"><Avatar person={profile} size="profile-avatar" /><div className="profile-main"><div className="profile-title"><h1>{profile.name}</h1>{profile.verified && <span className="verified large"><Check size={12} strokeWidth={3} /></span>}</div><p className="profile-handle">@{profile.username}</p><p className="profile-bio">{profile.bio || 'Collecting moments. Finding the good stuff.'}</p><div className="profile-stats"><span><strong>{posts.filter(p => p.creatorId === profile.id).length}</strong> posts</span><span><strong>{number(profile.followers || 0)}</strong> followers</span>{isOwnProfile && <span><strong>{followingIds.length}</strong> following</span>}</div></div><div className="profile-buttons">{isOwnProfile ? <><button className="secondary-button" onClick={() => setPopup('edit')}><Settings2 size={15} />Edit profile</button>{mode === 'live' && <button className="icon-button" aria-label="Sign out" onClick={() => void action(async () => { await social.signOut(); navigate('feed'); })}><LogOut size={19} /></button>}</> : <><button className={followingIds.includes(profile.id) ? 'secondary-button' : 'primary-button'} onClick={() => void action(() => social.toggleFollow(profile.id))}>{followingIds.includes(profile.id) ? <><Check size={16} />Following</> : <><Plus size={16} />Follow</>}</button><button className="secondary-button" onClick={() => openMessage(profile.id)}><MessageCircle size={16} />Message</button></>}</div></section><div className="profile-tabs" role="tablist" aria-label="Profile content">{(isOwnProfile ? ['Posts', 'Saved', 'Reposts'] : ['Posts', 'Reposts']).map(tab => <button role="tab" aria-selected={profileTab === tab} key={tab} className={profileTab === tab ? 'active' : ''} onClick={() => setProfileTab(tab)}>{tab === 'Posts' ? <Grid2X2 size={16} /> : tab === 'Saved' ? <Bookmark size={16} /> : <Repeat2 size={16} />}{tab}</button>)}</div><FeedGrid {...feedActions} items={profilePosts} emptyTitle={isOwnProfile ? 'Your perspective belongs here.' : 'The story is just getting started.'} emptyDescription={isOwnProfile ? 'Create a post or save a little inspiration to make this space yours.' : 'Follow this creator and check back for their first post.'} /></> : <Empty icon={<UserRound />} title="Make a little space for you." description="Create your account to share your perspective and find your people." action={<button className="primary-button" onClick={() => setPopup('auth')}>Get started <ArrowRight size={16} /></button>} />}</>}

        {view === 'messages' && <><section className="page-intro compact"><div><p className="eyebrow"><span />GOOD CONVERSATIONS START HERE</p><h1>Keep in <em>touch.</em></h1><p className="intro-description">Send a hello. Share an idea. Find your people.</p></div><span className="outline-tag"><MessageCircle size={15} />YOUR INBOX</span></section>{user ? <MessagesPanel key={`${mode}:${user.id}`} activeId={conversationId} setActiveId={id => { setConversationId(id); void social.markConversationRead(id).catch(() => {}); }} openProfile={openProfile} toast={setToast} /> : <Empty icon={<MessageCircle />} title="There’s a conversation waiting." description="Sign in to send private messages to other creators." action={<button className="primary-button" onClick={() => setPopup('auth')}>Sign in <ArrowRight size={16} /></button>} />}</>}

        <footer className="page-footer"><BrandMark className="footer-lockup" /><p>Keep the good stuff.</p><a className="media-credits-link" href="/media/SOURCES.md" target="_blank" rel="noopener noreferrer">Media credits</a><span className="demo-indicator"><span />{mode === 'demo' ? 'Demo · saved in this browser' : !social.backendConfigured ? 'Community · setup required' : social.syncStatus === 'offline' ? 'Community · reconnecting' : social.syncStatus === 'connecting' ? 'Community · connecting' : 'Community · connected'}</span></footer>
      </main>
    </div>
    <nav className="mobile-bottom-nav" aria-label="Mobile navigation">{navItems.slice(0, 5).map(({ id, icon: Icon, label }) => <button key={id} className={view === id ? 'active' : ''} onClick={() => id === 'boards' ? openLibrary('saved') : navigate(id)} aria-label={label}><Icon size={21} /><span>{label === 'Collections' ? 'Saved' : label}</span></button>)}</nav>
    {popup === 'create' && <CreateDialog onClose={() => setPopup(null)} onCreated={post => { setPopup(null); notify('Your post is published'); openPost(post); }} />}
    {popup === 'edit' && <EditProfileDialog onClose={() => setPopup(null)} />}
    {popup === 'auth' && !social.recoveryRequested && <AuthDialog initialTab={authTab} onClose={() => { setPopup(null); setAuthTab('signin'); }} />}
    {popup === 'board' && <NewBoardDialog onClose={() => setPopup(null)} />}
    {selectedPost && <PostDetail key={`${mode}:${user?.id ?? 'guest'}:${selectedPost.id}`} post={selectedPost} onClose={closePost} onShare={() => setSharePost(selectedPost)} onOpenPost={openPost} suspended={!!(popup || sharePost || social.recoveryRequested)} openProfile={openProfile} requireAuth={() => setPopup('auth')} onTag={tag => { closePost(); navigate('explore'); updateSearch(`#${tag}`, 'explore'); }} action={action} />}
    {selectedPostId && !selectedPost && !loading && !popup && !sharePost && <Dialog title="This find is unavailable" onClose={closePost}><div className="empty-state"><Compass /><h2>This story isn’t here yet.</h2><p>{mode === 'demo' ? 'Demo posts and uploads are saved in the browser where they were created. Shared demo links only open seeded content elsewhere.' : 'This post may have been removed or is no longer available.'}</p><button className="primary-button" onClick={closePost}>Back to exploring</button></div></Dialog>}
    {sharePost && <ShareDialog post={sharePost} onClose={() => setSharePost(null)} />}
    {social.recoveryRequested && <PasswordRecoveryDialog onClose={social.cancelRecovery} onRequestReset={() => { social.cancelRecovery(); setAuthTab('reset'); setPopup('auth'); }} />}
    {toast && <div className="toast" role="status"><span><Check size={16} /></span>{toast}<button onClick={() => setToast('')} aria-label="Dismiss notification"><X size={14} /></button></div>}
  </div>;
}

function Empty({ icon, title, description, action }: { icon: ReactNode; title: string; description: string; action?: ReactNode }) { return <div className="empty-state"><span className="empty-icon">{icon}</span><h2>{title}</h2><p>{description}</p>{action}</div>; }
function ActionRound({ icon, label, text, active, onClick }: { icon: ReactNode; label: string; text: string; active?: boolean; onClick: () => void }) { return <div className="round-action"><button aria-label={label} aria-pressed={active} className={active ? 'active' : ''} onClick={onClick}>{icon}</button><span>{text}</span></div>; }

function PostDetail({ post, onClose, onShare, onOpenPost, suspended, openProfile, requireAuth, onTag, action }: { post: Post; onClose: () => void; onShare: () => void; onOpenPost: (post: Post) => void; suspended: boolean; openProfile: (id: string) => void; requireAuth: () => void; onTag: (tag: string) => void; action: (run: () => Promise<unknown>, success?: string) => Promise<void> }) {
  const social = useSocial();
  const { user, creators, likedIds, savedIds, repostedIds, boards } = social;
  const [comment, setComment] = useState('');
  const [sending, setSending] = useState(false);
  const [commentError, setCommentError] = useState('');
  const [boardMenu, setBoardMenu] = useState(false);
  const commentVersion = useRef(0);
  const pendingComment = useRef<object | null>(null);
  useEffect(() => () => { pendingComment.current = null; }, []);
  useEffect(() => { setComment(''); setCommentError(''); setBoardMenu(false); }, [user?.id]);
  const person = creators.find(c => c.id === post.creatorId) || (user?.id === post.creatorId ? user : undefined);
  const comments = social.comments.filter(c => c.postId === post.id);
  async function submit(e: FormEvent) {
    e.preventDefault(); if (!user) { requireAuth(); return; } if (!comment.trim() || pendingComment.current) return;
    const request = {};
    const version = commentVersion.current;
    pendingComment.current = request;
    const isCurrent = () => pendingComment.current === request;
    setSending(true); setCommentError('');
    try {
      await social.addComment(post.id, comment.trim());
      if (isCurrent() && commentVersion.current === version) setComment('');
    } catch (e) {
      if (isCurrent() && !(e instanceof Error && e.name === 'AbortError')) setCommentError(e instanceof Error ? e.message : 'Could not post comment.');
    } finally {
      if (isCurrent()) { pendingComment.current = null; setSending(false); }
    }
  }
  return <Dialog title={post.title} onClose={onClose} className="post-dialog"><div className="post-detail-layout"><div className="detail-media">{post.mediaType === 'video' ? <VideoPlayer src={post.mediaUrl} poster={post.thumbnail} title={post.title} autoPlay suspended={suspended} /> : <img src={post.mediaUrl} alt={post.title} />}</div><div className="detail-panel"><div className="detail-creator"><Avatar person={person} onClick={() => { onClose(); openProfile(post.creatorId); }} /><button onClick={() => { onClose(); openProfile(post.creatorId); }}><strong>{person?.name || 'A creator'}</strong><small>@{person?.username || 'creator'}</small></button>{person?.id !== user?.id && <button className="text-button coral-text" onClick={() => void action(() => social.toggleFollow(post.creatorId))}>{social.followingIds.includes(post.creatorId) ? 'Following' : 'Follow'}</button>}</div><h2>{post.title}</h2><p className="detail-description">{post.description}</p><div className="detail-tags">{post.tags.map(t => <button key={t} onClick={() => onTag(t)}>#{t}</button>)}</div><div className="detail-stats">{number(post.views)} views<span>·</span>{new Date(post.createdAt).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' })}</div><div className="detail-comments"><h3>The conversation <span>{comments.length}</span></h3>{comments.length ? comments.map(c => { const creator = creators.find(u => u.id === c.creatorId) || (user?.id === c.creatorId ? user : undefined); return <div className="comment" key={c.id}><Avatar person={creator} size="small" /><div><strong>{creator?.name || 'Community member'}<time>{date(c.createdAt)}</time></strong><p>{c.text}</p></div></div>; }) : <p className="no-comments">A fresh perspective starts a good conversation. Leave the first comment.</p>}</div><div className="detail-actions"><button className={likedIds.includes(post.id) ? 'liked' : ''} aria-label={likedIds.includes(post.id) ? 'Unlike post' : 'Like post'} aria-pressed={likedIds.includes(post.id)} onClick={() => void action(() => social.toggleLike(post.id))}><Heart size={22} fill={likedIds.includes(post.id) ? 'currentColor' : 'none'} /><span>{number(post.likes)}</span></button><button className={repostedIds.includes(post.id) ? 'coral-text' : ''} aria-label="Repost post" aria-pressed={repostedIds.includes(post.id)} onClick={() => void action(() => social.toggleRepost(post.id), repostedIds.includes(post.id) ? 'Repost removed' : 'Reposted to your profile')}><Repeat2 size={22} /></button><button aria-label="Share post" onClick={onShare}><ArrowUpRight size={23} /></button><div className="detail-save"><button className={savedIds.includes(post.id) ? 'coral-text' : ''} aria-label={savedIds.includes(post.id) ? 'Unsave post' : 'Save post'} aria-pressed={savedIds.includes(post.id)} onClick={() => void action(() => social.toggleSave(post.id), savedIds.includes(post.id) ? 'Removed from saved' : 'Saved to your collection')}><Bookmark size={22} fill={savedIds.includes(post.id) ? 'currentColor' : 'none'} /></button><button aria-label="Choose collection" onClick={() => user ? setBoardMenu(!boardMenu) : requireAuth()}><ChevronDown size={16} /></button>{boardMenu && <div className="save-board-menu"><strong>Save to collection</strong>{boards.length ? boards.map(b => <button key={b.id} onClick={() => { void action(() => social.saveToBoard(post.id, b.id), `Saved to ${b.name}`); setBoardMenu(false); }}><Bookmark size={14} />{b.name}{b.postIds.includes(post.id) && <Check size={14} />}</button>) : <p>Create a collection from your sidebar first.</p>}</div>}</div></div><form className="comment-form" onSubmit={submit} aria-busy={sending}><Avatar person={user} size="small" /><input aria-label="Write a comment" placeholder="Add your perspective…" value={comment} maxLength={2000} onChange={e => { commentVersion.current += 1; setComment(e.target.value); }} /><button type="submit" disabled={!comment.trim() || sending} aria-label="Post comment"><Send size={18} /></button></form>{commentError && <p role="alert" className="form-error">{commentError}</p>}<RelatedStories post={post} items={social.posts} onOpen={onOpenPost} /></div></div></Dialog>;
}

function MessagesPanel({ activeId, setActiveId, openProfile, toast }: { activeId: string | null; setActiveId: (id: string) => void; openProfile: (id: string) => void; toast: (s: string) => void }) {
  const { user, creators, conversations, sendMessage, markConversationRead, mode, loading } = useSocial();
  const [search, setSearch] = useState('');
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const draftVersions = useRef<Record<string, number>>({});
  const draftAttempts = useRef<Record<string, { version: number; text: string; id: string }>>({});
  const pendingSend = useRef<object | null>(null);
  const owner = `${mode}:${user?.id ?? ''}`;
  const currentOwner = useRef(owner);
  currentOwner.current = owner;
  const [defaultPeer, setDefaultPeer] = useState<string | null>(null);
  const historyRef = useRef<HTMLDivElement>(null);
  const followLatest = useRef(true);
  const previousPeer = useRef<string | undefined>(undefined);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const markedRef = useRef('');
  const threadHeaderRef = useRef<HTMLDivElement>(null);
  const peopleSearchRef = useRef<HTMLInputElement>(null);
  const recipientButtons = useRef(new Map<string, HTMLButtonElement>());
  const navigationFocus = useRef<{ screen: 'thread' | 'list'; recipient?: string } | null>(null);
  const chosenId = activeId === '' ? undefined : activeId || defaultPeer || conversations[0]?.creatorId;
  const draft = chosenId ? drafts[chosenId] || '' : '';
  // On phones these destinations replace each other. Keep focus within the
  // newly visible destination when its opener disappears.
  useEffect(() => {
    const destination = navigationFocus.current;
    navigationFocus.current = null;
    if (!destination || !window.matchMedia('(max-width: 600px)').matches) return;
    const target = destination.screen === 'thread'
      ? threadHeaderRef.current
      : recipientButtons.current.get(destination.recipient || '') ?? peopleSearchRef.current;
    target?.focus({ preventScroll: true });
  }, [activeId]);
  function selectRecipient(id: string) {
    navigationFocus.current = { screen: 'thread', recipient: id };
    setActiveId(id); setSearch('');
  }
  function showConversations() {
    navigationFocus.current = { screen: 'list', recipient: chosenId };
    setActiveId('');
  }
  function setDraft(value: string) {
    if (!chosenId) return;
    draftVersions.current[chosenId] = (draftVersions.current[chosenId] ?? 0) + 1;
    setDrafts(previous => ({ ...previous, [chosenId]: value }));
  }
  useEffect(() => () => { pendingSend.current = null; }, []);
  useEffect(() => { if (!loading && activeId === null && !defaultPeer && conversations[0]) setDefaultPeer(conversations[0].creatorId); }, [activeId, defaultPeer, conversations, loading]);
  const person = creators.find(c => c.id === chosenId);
  const conversation = conversations.find(c => c.creatorId === chosenId);
  const candidates = search ? creators.filter(c => c.id !== user?.id && `${c.name} ${c.username}`.toLowerCase().includes(search.toLowerCase())) : conversations.map(c => creators.find(p => p.id === c.creatorId)).filter((c): c is Creator => !!c);
  useEffect(() => {
    if (previousPeer.current !== chosenId) { followLatest.current = true; previousPeer.current = chosenId; }
    const history = historyRef.current;
    if (history && (followLatest.current || conversation?.messages.at(-1)?.senderId === user?.id)) history.scrollTop = history.scrollHeight;
  }, [conversation?.messages.length, chosenId, user?.id]);
  useEffect(() => {
    const visible = activeId || window.matchMedia('(min-width: 601px)').matches;
    const signature = `${chosenId}:${conversation?.messages.at(-1)?.id}`;
    if (!loading && visible && chosenId && conversation?.unread && markedRef.current !== signature) {
      markedRef.current = signature;
      void markConversationRead(chosenId).catch(() => {});
    }
  }, [chosenId, activeId, conversation?.unread, conversation?.messages.length, markConversationRead, loading]);
  async function submit(e: FormEvent) {
    e.preventDefault(); if (!draft.trim() || !chosenId || pendingSend.current) return;
    const recipient = chosenId, version = draftVersions.current[recipient] ?? 0;
    const text = draft.trim();
    let attempt = draftAttempts.current[recipient];
    if (!attempt || attempt.version !== version || attempt.text !== text) {
      attempt = { version, text, id: crypto.randomUUID() };
      draftAttempts.current[recipient] = attempt;
    }
    const request = {};
    pendingSend.current = request;
    const isCurrent = () => pendingSend.current === request && currentOwner.current === owner;
    setSending(true);
    try {
      await sendMessage(recipient, text, attempt.id);
      if (isCurrent()) {
        if (draftAttempts.current[recipient] === attempt) delete draftAttempts.current[recipient];
        setDrafts(previous => draftVersions.current[recipient] === version ? { ...previous, [recipient]: '' } : previous);
      }
    } catch (error) {
      if (isCurrent() && !(error instanceof Error && error.name === 'AbortError')) toast(error instanceof Error ? error.message : 'Could not send message.');
    } finally {
      if (isCurrent()) { pendingSend.current = null; setSending(false); }
    }
  }
  return <section className={`messages-layout ${person && activeId ? 'has-conversation' : ''}`}><aside className="conversation-list"><div className="inbox-heading"><h2>Messages <span>{conversations.length}</span></h2><button className="icon-button" aria-label="New message" onClick={() => document.getElementById('people-search')?.focus()}><Plus size={19} /></button></div><div className="people-search"><Search size={16} /><input ref={peopleSearchRef} id="people-search" aria-label="Find a person to message" value={search} onChange={e => setSearch(e.target.value)} placeholder="Find your people" /></div><div className="conversation-items">{candidates.length ? candidates.map(c => { const conv = conversations.find(item => item.creatorId === c.id), last = conv?.messages.at(-1); return <button className={`conversation-item ${chosenId === c.id ? 'active' : ''}`} key={c.id} ref={element => { if (element) recipientButtons.current.set(c.id, element); else recipientButtons.current.delete(c.id); }} onClick={() => selectRecipient(c.id)}><Avatar person={c} /><span><strong>{c.name}<time>{last ? date(last.createdAt) : ''}</time></strong><small>{last ? `${last.senderId === user?.id ? 'You: ' : ''}${last.text}` : `Say hello to @${c.username}`}</small></span>{!!conv?.unread && <i>{conv.unread}</i>}</button>; }) : <p className="inbox-empty">{search ? 'No people found. Try another name.' : 'Search for a creator to start a conversation.'}</p>}</div><div className="inbox-note"><MessageCircle size={15} /><span>{mode === 'demo' ? 'Demo conversations stay in this browser.' : 'Only you and the recipient can read your messages.'}</span></div></aside><div className="message-thread">{person ? <><div className="thread-header" ref={threadHeaderRef} role="group" aria-label={`Conversation with ${person.name}`} tabIndex={-1}><button className="icon-button thread-back" aria-label="Back to conversations" onClick={showConversations}><ChevronLeft size={20} /></button><Avatar person={person} onClick={() => openProfile(person.id)} /><button onClick={() => openProfile(person.id)}><strong>{person.name}</strong><small>@{person.username}</small></button><button className="icon-button" onClick={() => openProfile(person.id)} aria-label="View message recipient profile"><UserRound size={18} /></button></div><div className="message-history" ref={historyRef} onScroll={() => { const history = historyRef.current; if (history) followLatest.current = history.scrollHeight - history.scrollTop - history.clientHeight < 60; }}><div className="conversation-start"><Avatar person={person} size="medium" /><strong>{person.name}</strong><span>{mode === 'demo' ? 'A fictional conversation to try the experience.' : 'A good conversation can start with a hello.'}</span></div>{conversation?.messages.map(m => <div className={`message-bubble ${m.senderId === user?.id ? 'outgoing' : 'incoming'}`} key={m.id}><p>{m.text}</p><time>{date(m.createdAt)}</time></div>)}<div ref={bottomRef} /></div><form className="message-form" onSubmit={submit} aria-busy={sending}><input aria-label="Your message" placeholder={`Message ${person.name.split(' ')[0]}…`} value={draft} maxLength={2000} onChange={e => setDraft(e.target.value)} /><button className="primary-button" type="submit" disabled={!draft.trim() || sending} aria-label="Send message"><Send size={17} /></button></form></> : <Empty icon={<MessageCircle />} title="A good place to say hello." description="Choose a conversation or search for someone new." />}</div></section>;
}
