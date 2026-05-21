import React, { useState, useEffect } from 'react';
import {
  Users, Trophy, Shield, Zap, Crown, ChevronRight,
  Plus, Copy, Check, X, Search, Star, Swords, Target,
  Share2, Link2, ExternalLink
} from 'lucide-react';
import { API } from '../config';
import SubscriptionWidget from './squad/SubscriptionWidget';
import PowerupSelector from './squad/PowerupSelector';
import DailyBonusClaimButton from './squad/DailyBonusClaimButton';

const SquadDashboard = ({ token, userSquad, onSquadUpdate }) => {
  const [view, setView] = useState(userSquad ? 'my-squad' : 'browse');
  const [squads, setSquads] = useState([]);
  const [squadDetails, setSquadDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [showItemsModal, setShowItemsModal] = useState(false);
  const [selectedSquad, setSelectedSquad] = useState(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [currentUserId, setCurrentUserId] = useState(null);

  useEffect(() => {
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        setCurrentUserId(payload.id || payload.entryId || payload.userId);
      } catch (e) {
        console.error('Failed to decode token', e);
      }
    }
  }, [token]);

  useEffect(() => {
    if (userSquad) {
      fetchSquadDetails(userSquad.id);
    } else {
      fetchSquads();
    }
  }, [userSquad]);

  const fetchSquads = async () => {
    try {
      const res = await fetch(`${API.URL}/api/rewards/squads?limit=20`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setSquads(data.squads);
      }
    } catch (error) {
      console.error('Failed to fetch squads:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchSquadDetails = async (squadId) => {
    try {
      const res = await fetch(`${API.URL}/api/rewards/squads/${squadId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        console.log('Squad details fetched:', data);
        // Ensure members is always an array
        if (!data.members) {
          data.members = [];
        }
        setSquadDetails(data);
      }
    } catch (error) {
      console.error('Failed to fetch squad details:', error);
    } finally {
      setLoading(false);
    }
  };

  const getTierColor = (tier) => {
    const colors = {
      bronze: '#cd7f32',
      silver: '#c0c0c0',
      gold: '#ffd700',
      platinum: '#e5e4e2',
      diamond: '#b9f2ff'
    };
    return colors[tier] || '#cfb53b';
  };

  const getTierIcon = (tier) => {
    if (tier === 'diamond' || tier === 'platinum') return <Crown size={14} />;
    if (tier === 'gold') return <Trophy size={14} />;
    return <Shield size={14} />;
  };

  const copyInviteCode = () => {
    if (squadDetails?.inviteCode) {
      navigator.clipboard.writeText(squadDetails.inviteCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  const getShareLink = () => {
    return `${window.location.origin}/squad/join/${squadDetails?.inviteCode}`;
  };

  const copyShareLink = () => {
    const link = getShareLink();
    const message = `Join my squad "${squadDetails?.name}" on HEIR!\n${link}`;
    navigator.clipboard.writeText(message);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const shareToTwitter = () => {
    const link = getShareLink();
    const text = encodeURIComponent(`Join my squad "${squadDetails?.name}" on @heir_es! We're ${squadDetails?.tier} tier with ${squadDetails?.totalPoints?.toLocaleString()} points.`);
    const url = encodeURIComponent(link);
    window.open(`https://twitter.com/intent/tweet?text=${text}&url=${url}`, '_blank', 'width=600,height=400');
  };

  const shareToTelegram = () => {
    const link = getShareLink();
    const text = encodeURIComponent(`Join my squad "${squadDetails?.name}" on HEIR! ${squadDetails?.tier?.toUpperCase()} tier with ${squadDetails?.totalPoints?.toLocaleString()} points`);
    window.open(`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${text}`, '_blank');
  };

  // My Squad View
  if (userSquad && squadDetails) {
    const isLeader = squadDetails.createdBy?.id === currentUserId || squadDetails.createdBy?._id === currentUserId;
    
    return (
      <div style={styles.container}>
        {/* Squad Header */}
        <div style={styles.squadHeader}>
          <div style={styles.avatarLarge}>{squadDetails.avatar}</div>
          <div style={styles.squadInfo}>
            <h3 style={styles.squadName}>{squadDetails.name}</h3>
            <div style={{
              ...styles.tierBadge,
              background: `${getTierColor(squadDetails.tier)}20`,
              border: `1px solid ${getTierColor(squadDetails.tier)}40`
            }}>
              {getTierIcon(squadDetails.tier)}
              <span style={{ color: getTierColor(squadDetails.tier) }}>
                {squadDetails.tier.toUpperCase()}
              </span>
            </div>
          </div>
          <div style={styles.squadPoints}>
            <span style={styles.pointsValue}>{squadDetails.totalPoints.toLocaleString()}</span>
            <span style={styles.pointsLabel}>pts</span>
          </div>
        </div>

        {/* Stats Row */}
        <div style={styles.statsGrid}>
          <div style={styles.statCard}>
            <Users size={16} color="#cfb53b" />
            <span style={styles.statNumber}>{squadDetails.memberCount}/{squadDetails.maxMembers}</span>
            <span style={styles.statText}>Members</span>
          </div>
          <div style={styles.statCard}>
            <Zap size={16} color="#cfb53b" />
            <span style={styles.statNumber}>{squadDetails.stats?.totalCheckIns || 0}</span>
            <span style={styles.statText}>Check-ins</span>
          </div>
          <div style={styles.statCard}>
            <Target size={16} color="#cfb53b" />
            <span style={styles.statNumber}>{squadDetails.stats?.eventsAttended || 0}</span>
            <span style={styles.statText}>Events</span>
          </div>
        </div>

        {/* Squad Subscription Section */}
        <SubscriptionWidget 
          token={token}
          squadId={squadDetails.id}
          isLeader={isLeader}
          onSubscriptionChange={(subscriptionData) => {
            setSquadDetails(prev => ({
              ...prev,
              isPremium: subscriptionData.isActive,
              subscription: subscriptionData
            }));
          }}
        />

        {/* Premium Features */}
        {squadDetails.isPremium && (
          <>
            <PowerupSelector
              token={token}
              squadId={squadDetails.id}
              isLeader={isLeader}
              currentPowerups={squadDetails.activePowerups || []}
              onPowerupsChange={(powerups) => {
                setSquadDetails(prev => ({
                  ...prev,
                  activePowerups: powerups
                }));
              }}
            />
            
            <DailyBonusClaimButton
              token={token}
              squadId={squadDetails.id}
              currentStreak={squadDetails.subscription?.dailyLoginStreak || 0}
              onBonusClaimed={(streak, rewards) => {
                setSquadDetails(prev => ({
                  ...prev,
                  subscription: {
                    ...prev.subscription,
                    dailyLoginStreak: streak
                  }
                }));
              }}
            />
          </>
        )}

        {/* Invite Section */}
        <div style={styles.inviteSection}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
            <span style={styles.inviteLabel}>Invite Code</span>
            <button onClick={copyInviteCode} style={styles.inviteCodeBtn}>
              <code style={styles.inviteCode}>{squadDetails.inviteCode || 'N/A'}</code>
              {copiedCode ? <Check size={14} color="#22c55e" /> : <Copy size={14} />}
            </button>
          </div>
        </div>

        {/* Share Link */}
        <div style={styles.shareSection}>
          <button onClick={copyShareLink} style={styles.shareBtn}>
            {copiedLink ? <Check size={14} color="#22c55e" /> : <Link2 size={14} />}
            {copiedLink ? 'Copied!' : 'Copy Invite Link'}
          </button>
          <button onClick={shareToTwitter} style={styles.socialBtn} title="Share on X">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
            </svg>
          </button>
          <button onClick={shareToTelegram} style={styles.socialBtn} title="Share on Telegram">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.562 8.161c-.18 1.897-.962 6.502-1.359 8.627-.168.9-.5 1.201-.82 1.23-.697.064-1.226-.461-1.901-.903-1.056-.692-1.653-1.123-2.678-1.799-1.185-.781-.417-1.21.258-1.911.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.139-5.062 3.345-.479.329-.913.489-1.302.481-.428-.009-1.252-.242-1.865-.442-.751-.244-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.831-2.529 6.998-3.015 3.333-1.386 4.025-1.627 4.477-1.635.099-.002.321.023.465.141.121.099.154.232.17.325.015.093.034.306.019.472z"/>
            </svg>
          </button>
        </div>

        {/* Items Inventory */}
        {squadDetails.items?.length > 0 && (
          <div style={styles.itemsSection}>
            <div style={styles.sectionHeader}>
              <Swords size={16} />
              <span>Items ({squadDetails.items.length})</span>
              <button onClick={() => setShowItemsModal(true)} style={styles.viewAllBtn}>
                View All <ChevronRight size={14} />
              </button>
            </div>
            <div style={styles.itemsPreview}>
              {squadDetails.items.slice(0, 4).map((item, i) => (
                <div key={i} style={styles.itemChip}>
                  {getItemEmoji(item.type)}
                  {item.quantity > 1 && <span style={styles.itemQty}>x{item.quantity}</span>}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Active Effects */}
        {squadDetails.activeEffects?.length > 0 && (
          <div style={styles.effectsSection}>
            <span style={styles.effectsLabel}>Active Effects</span>
            {squadDetails.activeEffects.map((effect, i) => (
              <div key={i} style={styles.effectBadge}>
                {getEffectInfo(effect.type).emoji} {getEffectInfo(effect.type).name}
              </div>
            ))}
          </div>
        )}

        {/* Members List */}
        <div style={styles.membersSection}>
          <div style={styles.sectionHeader}>
            <Users size={16} />
            <span>Members ({squadDetails.members?.length || 0})</span>
          </div>
          <div style={styles.membersList}>
            {squadDetails.members && squadDetails.members.length > 0 ? (
              squadDetails.members.map((member, i) => (
                <div key={member.id || i} style={styles.memberRow}>
                  <div style={styles.memberInfo}>
                    <span style={styles.memberName}>@{member.username || 'anon'}</span>
                    {squadDetails.createdBy?.id === member.id && (
                      <Crown size={12} color="#ffd700" style={{ marginLeft: '4px' }} />
                    )}
                  </div>
                  <div style={styles.memberStats}>
                    <span style={styles.memberPoints}>{member.points?.toLocaleString() || 0} pts</span>
                    {member.streak > 0 && (
                      <span style={styles.memberStreak}>🔥{member.streak}</span>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div style={styles.emptyState}>
                <Users size={24} style={{ color: 'var(--color-text-subtle)' }} />
                <p style={{ color: 'var(--color-text-subtle)', marginTop: '0.5rem' }}>
                  No members yet. Invite friends to join!
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Items Modal */}
        {showItemsModal && (
          <ItemsModal
            items={squadDetails.items}
            onClose={() => setShowItemsModal(false)}
            onUseItem={async (itemType, targetId) => {
              try {
                const res = await fetch(`${API.URL}/api/rewards/squads/${squadDetails.id}/use-item`, {
                  method: 'POST',
                  headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                  },
                  body: JSON.stringify({ itemType, targetSquadId: targetId })
                });
                const data = await res.json();
                if (res.ok) {
                  alert(data.message || 'Item used successfully!');
                  fetchSquadDetails(squadDetails.id);
                  setShowItemsModal(false);
                } else {
                  alert(data.error || 'Failed to use item');
                }
              } catch (e) {
                console.error('Item use error:', e);
                alert('Failed to use item');
              }
            }}
            isLeader={squadDetails.createdBy?.id === currentUserId || squadDetails.createdBy?._id === currentUserId}
          />
        )}
      </div>
    );
  }

  // Browse Squads View
  return (
    <div style={styles.container}>
      <div style={styles.browseHeader}>
        <h3 style={styles.title}>Squads</h3>
        <button onClick={() => setShowCreateModal(true)} style={styles.createBtn}>
          <Plus size={16} />
          Create
        </button>
      </div>

      {loading ? (
        <div style={styles.loadingPulse}></div>
      ) : (
        <div style={styles.squadsList}>
          {squads.map(squad => (
            <div
              key={squad.id}
              style={styles.squadCard}
              onClick={() => {
                setSelectedSquad(squad);
                setShowJoinModal(true);
              }}
            >
              <div style={styles.squadCardLeft}>
                <div style={styles.avatar}>{squad.avatar || '🏆'}</div>
                <div>
                  <div style={styles.cardName}>{squad.name}</div>
                  <div style={{
                    ...styles.cardTier,
                    color: getTierColor(squad.tier)
                  }}>
                    {getTierIcon(squad.tier)} {squad.tier}
                  </div>
                </div>
              </div>
              <div style={styles.squadCardRight}>
                <div style={styles.cardPoints}>{squad.totalPoints?.toLocaleString()}</div>
                <div style={styles.cardMembers}>
                  <Users size={12} /> {squad.memberCount}/{squad.maxMembers}
                </div>
              </div>
            </div>
          ))}

          {squads.length === 0 && (
            <div style={styles.emptyState}>
              <Users size={32} style={{ color: 'var(--color-text-subtle)' }} />
              <p>No squads yet. Be the first to create one!</p>
            </div>
          )}
        </div>
      )}

      {/* Create Squad Modal */}
      {showCreateModal && (
        <CreateSquadModal
          token={token}
          onClose={() => setShowCreateModal(false)}
          onCreated={(newSquad) => {
            setShowCreateModal(false);
            if (onSquadUpdate) onSquadUpdate(newSquad);
          }}
        />
      )}

      {/* Join Squad Modal */}
      {showJoinModal && selectedSquad && (
        <JoinSquadModal
          token={token}
          squad={selectedSquad}
          onClose={() => {
            setShowJoinModal(false);
            setSelectedSquad(null);
          }}
          onJoined={(squad) => {
            setShowJoinModal(false);
            if (onSquadUpdate) onSquadUpdate(squad);
          }}
        />
      )}
    </div>
  );
};

// Create Squad Modal
const CreateSquadModal = ({ token, onClose, onCreated }) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [avatar, setAvatar] = useState('🏆');
  const [isPublic, setIsPublic] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  const emojis = ['🏆', '⚡', '🔥', '💎', '🚀', '👑', '🌟', '⭐', '🎯', '💪', '🦁', '🐉'];

  const handleCreate = async () => {
    if (!name || name.length < 3) {
      setError('Name must be at least 3 characters');
      return;
    }

    setCreating(true);
    setError('');

    try {
      const res = await fetch(`${API.URL}/api/rewards/squads`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ name, description, avatar, isPublic })
      });

      const data = await res.json();

      if (res.ok) {
        onCreated(data.squad);
      } else {
        setError(data.error || 'Failed to create squad');
      }
    } catch (err) {
      setError('Failed to create squad');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div style={styles.modalOverlay} onClick={onClose}>
      <div style={styles.modal} onClick={e => e.stopPropagation()}>
        <div style={styles.modalHeader}>
          <h3>Create Squad</h3>
          <button onClick={onClose} style={styles.closeBtn}><X size={20} /></button>
        </div>

        <div style={styles.modalBody}>
          <div style={styles.formGroup}>
            <label>Avatar</label>
            <div style={styles.emojiPicker}>
              {emojis.map(e => (
                <button
                  key={e}
                  onClick={() => setAvatar(e)}
                  style={{
                    ...styles.emojiBtn,
                    ...(avatar === e ? styles.emojiBtnActive : {})
                  }}
                >
                  {e}
                </button>
              ))}
            </div>
          </div>

          <div style={styles.formGroup}>
            <label>Squad Name</label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Enter squad name"
              maxLength={30}
              style={styles.input}
            />
          </div>

          <div style={styles.formGroup}>
            <label>Description (optional)</label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="What's your squad about?"
              maxLength={200}
              style={styles.textarea}
            />
          </div>

          <div style={styles.formGroup}>
            <label style={styles.checkboxLabel}>
              <input
                type="checkbox"
                checked={isPublic}
                onChange={e => setIsPublic(e.target.checked)}
              />
              Public squad (anyone can join)
            </label>
          </div>

          {error && <div style={styles.errorMsg}>{error}</div>}

          <button
            onClick={handleCreate}
            disabled={creating}
            style={styles.primaryBtn}
          >
            {creating ? 'Creating...' : 'Create Squad (+100 pts)'}
          </button>
        </div>
      </div>
    </div>
  );
};

// Join Squad Modal
const JoinSquadModal = ({ token, squad, onClose, onJoined }) => {
  const [inviteCode, setInviteCode] = useState('');
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState('');

  const isPrivate = squad.isPublic === false;

  const handleJoin = async () => {
    setJoining(true);
    setError('');

    try {
      const res = await fetch(`${API.URL}/api/rewards/squads/${squad.id}/join`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ inviteCode: inviteCode || undefined })
      });

      const data = await res.json();

      if (res.ok) {
        onJoined(data.squad);
      } else {
        // Handle cooldown error with remaining time
        if (data.cooldownEndsAt) {
          const hoursLeft = Math.ceil((new Date(data.cooldownEndsAt) - new Date()) / (1000 * 60 * 60));
          setError(`Cooldown active: ${hoursLeft}h remaining before you can join a new squad`);
        } else {
          setError(data.error || data.message || 'Failed to join squad');
        }
      }
    } catch (err) {
      setError('Failed to join squad');
    } finally {
      setJoining(false);
    }
  };

  return (
    <div style={styles.modalOverlay} onClick={onClose}>
      <div style={styles.modal} onClick={e => e.stopPropagation()}>
        <div style={styles.modalHeader}>
          <h3>Join {squad.name}</h3>
          <button onClick={onClose} style={styles.closeBtn}><X size={20} /></button>
        </div>

        <div style={styles.modalBody}>
          <div style={styles.squadPreview}>
            <div style={styles.previewAvatar}>{squad.avatar}</div>
            <div style={styles.previewInfo}>
              <div style={styles.previewName}>{squad.name}</div>
              <div style={styles.previewStats}>
                {squad.totalPoints?.toLocaleString()} pts • {squad.memberCount}/{squad.maxMembers} members
              </div>
            </div>
          </div>

          {isPrivate && (
            <div style={styles.formGroup}>
              <label style={{ color: 'var(--color-text-muted)' }}>Invite Code</label>
              <input
                type="text"
                value={inviteCode}
                onChange={e => setInviteCode(e.target.value.toUpperCase())}
                placeholder="Enter invite code"
                style={styles.input}
              />
            </div>
          )}

          {error && <div style={styles.errorMsg}>{error}</div>}

          <button
            onClick={handleJoin}
            disabled={joining || (isPrivate && !inviteCode)}
            style={{
              ...styles.primaryBtn,
              opacity: (joining || (isPrivate && !inviteCode)) ? 0.5 : 1
            }}
          >
            {joining ? 'Joining...' : 'Join Squad (+50 pts)'}
          </button>
        </div>
      </div>
    </div>
  );
};

// Items Modal
const ItemsModal = ({ items, onClose, onUseItem, isLeader }) => {
  return (
    <div style={styles.modalOverlay} onClick={onClose}>
      <div style={styles.modal} onClick={e => e.stopPropagation()}>
        <div style={styles.modalHeader}>
          <h3>Squad Items</h3>
          <button onClick={onClose} style={styles.closeBtn}><X size={20} /></button>
        </div>

        <div style={styles.modalBody}>
          <div style={styles.itemsGrid}>
            {items.map((item, i) => {
              const info = getItemInfo(item.type);
              return (
                <div key={i} style={styles.itemCard}>
                  <div style={styles.itemHeader}>
                    <span style={styles.itemEmoji}>{info.emoji}</span>
                    <span style={styles.itemName}>{info.name}</span>
                    {item.quantity > 1 && (
                      <span style={styles.itemQuantity}>x{item.quantity}</span>
                    )}
                  </div>
                  <p style={styles.itemDescription}>{info.description}</p>
                  {isLeader && (
                    <button
                      onClick={() => onUseItem(item.type)}
                      style={styles.useItemBtn}
                    >
                      Use
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {items.length === 0 && (
            <div style={styles.emptyState}>
              <Swords size={32} style={{ color: 'var(--color-text-subtle)' }} />
              <p>No items yet. Earn them through events and challenges!</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Helper functions
const getItemEmoji = (type) => {
  const emojis = {
    // Buff items
    streak_shield: '🛡️', point_boost: '⚡', member_slot: '➕', freeze_pack: '❄️',
    xp_surge: '📈', rally_cry: '📣', tier_boost: '🎖️', event_pass: '🎫',
    // Nerf items
    point_drain: '💀', streak_breaker: '💔', cooldown_curse: '⏳', invite_block: '🚫',
    point_tax: '💸', fog_of_war: '🌫️', sabotage: '💣', morale_break: '😰',
    // Defense items
    shield: '🛡️', counter_attack: '↩️', fortify: '🏰', decoy: '🎭',
    // Special items
    golden_ticket: '🎟️', recruitment_drive: '📢', alliance: '🤝', time_warp: '⏰'
  };
  return emojis[type] || '📦';
};

const getItemInfo = (type) => {
  const items = {
    // Buff items
    streak_shield: { emoji: '🛡️', name: 'Streak Shield', description: 'Protect all members\' streaks for 24h' },
    point_boost: { emoji: '⚡', name: 'Point Boost', description: '2x points for squad for 24h' },
    member_slot: { emoji: '➕', name: 'Member Slot', description: 'Permanently increase max members by 1' },
    freeze_pack: { emoji: '❄️', name: 'Freeze Pack', description: 'Give all members a streak freeze' },
    xp_surge: { emoji: '📈', name: 'XP Surge', description: '+50% points for next 3 check-ins per member' },
    rally_cry: { emoji: '📣', name: 'Rally Cry', description: 'All members get +25 bonus on next check-in' },
    tier_boost: { emoji: '🎖️', name: 'Tier Boost', description: '+5 member slots for 48h' },
    event_pass: { emoji: '🎫', name: 'Event Pass', description: '+100% event points for next event' },
    // Nerf items
    point_drain: { emoji: '💀', name: 'Point Drain', description: 'Steal 5% of target squad\'s points' },
    streak_breaker: { emoji: '💔', name: 'Streak Breaker', description: 'Reset one random member\'s streak' },
    cooldown_curse: { emoji: '⏳', name: 'Cooldown Curse', description: 'Target can\'t check in for 6h' },
    invite_block: { emoji: '🚫', name: 'Invite Block', description: 'Block target from adding members for 48h' },
    point_tax: { emoji: '💸', name: 'Point Tax', description: 'Target loses 10% of points earned for 24h' },
    fog_of_war: { emoji: '🌫️', name: 'Fog of War', description: 'Hide target from leaderboard for 24h' },
    sabotage: { emoji: '💣', name: 'Sabotage', description: 'Reduce target\'s next event points by 50%' },
    morale_break: { emoji: '😰', name: 'Morale Break', description: 'Target\'s streak bonuses halved for 24h' },
    // Defense items
    shield: { emoji: '🛡️', name: 'Shield', description: 'Block next nerf item' },
    counter_attack: { emoji: '↩️', name: 'Counter Attack', description: 'Reflect next nerf back to sender' },
    fortify: { emoji: '🏰', name: 'Fortify', description: 'Immune to all nerfs for 12h' },
    decoy: { emoji: '🎭', name: 'Decoy', description: 'Next nerf hits nothing' },
    // Special items
    golden_ticket: { emoji: '🎟️', name: 'Golden Ticket', description: 'Random member gets +500 points' },
    recruitment_drive: { emoji: '📢', name: 'Recruitment Drive', description: 'Double points for new members for 48h' },
    alliance: { emoji: '🤝', name: 'Alliance', description: 'Share 10% of points with ally for 24h' },
    time_warp: { emoji: '⏰', name: 'Time Warp', description: 'Extend any active buff by 24h' }
  };
  return items[type] || { emoji: '📦', name: type, description: '' };
};

const getEffectInfo = (type) => {
  const effects = {
    streak_shield: { emoji: '🛡️', name: 'Streak Shield' },
    point_boost: { emoji: '⚡', name: '2x Points' },
    xp_surge: { emoji: '📈', name: 'XP Surge' },
    rally_cry: { emoji: '📣', name: 'Rally Cry' },
    tier_boost: { emoji: '🎖️', name: 'Tier Boost' },
    event_pass: { emoji: '🎫', name: 'Event Pass' },
    cooldown_curse: { emoji: '⏳', name: 'Cooldown' },
    invite_block: { emoji: '🚫', name: 'Invite Block' },
    point_tax: { emoji: '💸', name: 'Point Tax' },
    fog_of_war: { emoji: '🌫️', name: 'Hidden' },
    sabotage: { emoji: '💣', name: 'Sabotaged' },
    morale_break: { emoji: '😰', name: 'Low Morale' },
    shield: { emoji: '🛡️', name: 'Shield' },
    counter_attack: { emoji: '↩️', name: 'Counter' },
    fortify: { emoji: '🏰', name: 'Fortified' },
    decoy: { emoji: '🎭', name: 'Decoy' },
    recruitment_drive: { emoji: '📢', name: 'Recruiting' },
    alliance: { emoji: '🤝', name: 'Allied' }
  };
  return effects[type] || { emoji: '✨', name: type };
};

const styles = {
  container: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '12px',
    padding: '1.25rem'
  },
  browseHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1rem'
  },
  title: {
    margin: 0,
    fontSize: '1rem',
    fontWeight: 600,
    color: 'var(--color-text)'
  },
  createBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.25rem',
    padding: '0.5rem 0.75rem',
    background: 'linear-gradient(135deg, #cfb53b 0%, #b8a02e 100%)',
    border: 'none',
    borderRadius: '6px',
    color: '#000',
    fontSize: '0.8rem',
    fontWeight: 600,
    cursor: 'pointer'
  },
  squadsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem'
  },
  squadCard: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '0.75rem',
    background: 'var(--color-surface)',
    borderRadius: '8px',
    cursor: 'pointer',
    transition: 'background 0.2s'
  },
  squadCardLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem'
  },
  avatar: {
    width: '36px',
    height: '36px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'var(--color-surface)',
    borderRadius: '8px',
    fontSize: '1.25rem'
  },
  cardName: {
    color: 'var(--color-text)',
    fontWeight: 600,
    fontSize: '0.9rem'
  },
  cardTier: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.25rem',
    fontSize: '0.7rem',
    textTransform: 'uppercase',
    marginTop: '0.125rem'
  },
  squadCardRight: {
    textAlign: 'right'
  },
  cardPoints: {
    color: '#cfb53b',
    fontWeight: 700,
    fontSize: '0.95rem'
  },
  cardMembers: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.25rem',
    color: 'var(--color-text-subtle)',
    fontSize: '0.75rem',
    marginTop: '0.125rem'
  },
  // My Squad styles
  squadHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    marginBottom: '1rem'
  },
  avatarLarge: {
    width: '48px',
    height: '48px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'var(--color-surface)',
    borderRadius: '12px',
    fontSize: '1.75rem'
  },
  squadInfo: {
    flex: 1
  },
  squadName: {
    margin: 0,
    color: 'var(--color-text)',
    fontSize: '1.1rem',
    fontWeight: 600
  },
  tierBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.25rem',
    padding: '0.2rem 0.5rem',
    borderRadius: '4px',
    fontSize: '0.65rem',
    fontWeight: 600,
    textTransform: 'uppercase',
    marginTop: '0.25rem'
  },
  squadPoints: {
    textAlign: 'right'
  },
  pointsValue: {
    color: '#cfb53b',
    fontSize: '1.5rem',
    fontWeight: 700
  },
  pointsLabel: {
    color: 'var(--color-text-subtle)',
    fontSize: '0.75rem',
    marginLeft: '0.25rem'
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '0.5rem',
    marginBottom: '1rem'
  },
  statCard: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '0.25rem',
    padding: '0.75rem',
    background: 'var(--color-surface)',
    borderRadius: '8px'
  },
  statNumber: {
    color: 'var(--color-text)',
    fontSize: '1rem',
    fontWeight: 600
  },
  statText: {
    color: 'var(--color-text-subtle)',
    fontSize: '0.65rem',
    textTransform: 'uppercase'
  },
  inviteSection: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0.75rem',
    background: 'var(--color-surface)',
    borderRadius: '8px',
    marginBottom: '1rem'
  },
  inviteLabel: {
    color: 'var(--color-text-muted)',
    fontSize: '0.75rem'
  },
  inviteCodeBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    color: 'var(--color-text)'
  },
  inviteCode: {
    color: '#cfb53b',
    fontSize: '0.9rem',
    fontFamily: 'monospace'
  },
  shareSection: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    marginBottom: '1rem'
  },
  shareBtn: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    padding: '0.6rem 1rem',
    background: 'rgba(207,181,59,0.15)',
    border: '1px solid rgba(207,181,59,0.3)',
    borderRadius: '8px',
    color: '#cfb53b',
    fontSize: '0.8rem',
    fontWeight: 500,
    cursor: 'pointer',
    transition: 'background 0.2s'
  },
  socialBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '36px',
    height: '36px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '8px',
    color: 'var(--color-text-muted)',
    cursor: 'pointer',
    transition: 'background 0.2s, color 0.2s'
  },
  sectionHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    color: 'var(--color-text-muted)',
    fontSize: '0.8rem',
    marginBottom: '0.5rem'
  },
  viewAllBtn: {
    marginLeft: 'auto',
    display: 'flex',
    alignItems: 'center',
    gap: '0.25rem',
    background: 'none',
    border: 'none',
    color: '#cfb53b',
    fontSize: '0.75rem',
    cursor: 'pointer'
  },
  itemsSection: {
    marginBottom: '1rem'
  },
  itemsPreview: {
    display: 'flex',
    gap: '0.5rem'
  },
  itemChip: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.25rem',
    padding: '0.35rem 0.6rem',
    background: 'var(--color-surface)',
    borderRadius: '6px',
    fontSize: '1rem'
  },
  itemQty: {
    color: 'var(--color-text-muted)',
    fontSize: '0.7rem'
  },
  effectsSection: {
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '0.5rem',
    marginBottom: '1rem'
  },
  effectsLabel: {
    color: 'var(--color-text-muted)',
    fontSize: '0.75rem',
    marginRight: '0.5rem'
  },
  effectBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.25rem',
    padding: '0.25rem 0.5rem',
    background: 'rgba(207,181,59,0.2)',
    border: '1px solid rgba(207,181,59,0.3)',
    borderRadius: '4px',
    color: '#cfb53b',
    fontSize: '0.7rem'
  },
  membersSection: {
    marginTop: '0.5rem'
  },
  membersList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem'
  },
  memberRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '0.5rem',
    background: 'var(--color-surface)',
    borderRadius: '6px'
  },
  memberInfo: {
    display: 'flex',
    alignItems: 'center'
  },
  memberName: {
    color: 'var(--color-text)',
    fontSize: '0.85rem'
  },
  memberStats: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem'
  },
  memberPoints: {
    color: 'var(--color-text-muted)',
    fontSize: '0.8rem'
  },
  memberStreak: {
    fontSize: '0.75rem'
  },
  // Modal styles
  modalOverlay: {
    position: 'fixed',
    inset: 0,
    background: 'rgba(0,0,0,0.8)',
    backdropFilter: 'blur(4px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    padding: '1rem'
  },
  modal: {
    background: 'var(--color-bg, #1a1a1a)',
    borderRadius: '16px',
    border: '1px solid var(--color-border)',
    maxWidth: '400px',
    width: '100%',
    maxHeight: '90vh',
    overflow: 'auto'
  },
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '1rem 1.25rem',
    borderBottom: '1px solid var(--color-border)',
    color: 'var(--color-text)'
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--color-text-subtle)',
    cursor: 'pointer',
    padding: '0.25rem'
  },
  modalBody: {
    padding: '1.25rem'
  },
  formGroup: {
    marginBottom: '1rem',
    color: 'var(--color-text-muted)'
  },
  input: {
    width: '100%',
    padding: '0.75rem',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '8px',
    color: 'var(--color-text)',
    fontSize: '0.9rem',
    boxSizing: 'border-box',
    outline: 'none'
  },
  textarea: {
    width: '100%',
    padding: '0.75rem',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '8px',
    color: 'var(--color-text)',
    fontSize: '0.9rem',
    minHeight: '80px',
    resize: 'vertical',
    boxSizing: 'border-box',
    outline: 'none'
  },
  emojiPicker: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.5rem'
  },
  emojiBtn: {
    width: '40px',
    height: '40px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'var(--color-surface)',
    border: '2px solid transparent',
    borderRadius: '8px',
    fontSize: '1.25rem',
    cursor: 'pointer'
  },
  emojiBtnActive: {
    borderColor: '#cfb53b',
    background: 'rgba(207,181,59,0.1)'
  },
  checkboxLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    color: 'var(--color-text-muted)',
    fontSize: '0.85rem',
    cursor: 'pointer'
  },
  errorMsg: {
    padding: '0.75rem',
    background: 'rgba(239, 68, 68, 0.15)',
    border: '1px solid rgba(239, 68, 68, 0.3)',
    borderRadius: '8px',
    color: '#ef4444',
    fontSize: '0.85rem',
    marginBottom: '1rem'
  },
  primaryBtn: {
    width: '100%',
    padding: '0.875rem',
    background: 'linear-gradient(135deg, #cfb53b 0%, #b8a02e 100%)',
    border: 'none',
    borderRadius: '8px',
    color: '#000',
    fontSize: '0.9rem',
    fontWeight: 600,
    cursor: 'pointer'
  },
  squadPreview: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '1rem',
    background: 'var(--color-surface)',
    borderRadius: '8px',
    marginBottom: '1rem'
  },
  previewAvatar: {
    width: '48px',
    height: '48px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'var(--color-surface)',
    borderRadius: '12px',
    fontSize: '1.75rem'
  },
  previewInfo: {
    flex: 1
  },
  previewName: {
    color: 'var(--color-text)',
    fontWeight: 600,
    fontSize: '1rem'
  },
  previewStats: {
    color: 'var(--color-text-muted)',
    fontSize: '0.8rem',
    marginTop: '0.25rem'
  },
  itemsGrid: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem'
  },
  itemCard: {
    padding: '0.75rem',
    background: 'var(--color-surface)',
    borderRadius: '8px'
  },
  itemHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    marginBottom: '0.5rem'
  },
  itemEmoji: {
    fontSize: '1.25rem'
  },
  itemName: {
    color: 'var(--color-text)',
    fontWeight: 600,
    fontSize: '0.9rem'
  },
  itemQuantity: {
    marginLeft: 'auto',
    color: '#cfb53b',
    fontSize: '0.8rem',
    fontWeight: 600
  },
  itemDescription: {
    color: 'var(--color-text-muted)',
    fontSize: '0.8rem',
    margin: 0
  },
  useItemBtn: {
    marginTop: '0.5rem',
    padding: '0.5rem 1rem',
    background: 'rgba(207,181,59,0.2)',
    border: '1px solid rgba(207,181,59,0.3)',
    borderRadius: '6px',
    color: '#cfb53b',
    fontSize: '0.8rem',
    cursor: 'pointer'
  },
  emptyState: {
    textAlign: 'center',
    padding: '2rem',
    color: 'var(--color-text-subtle)'
  },
  loadingPulse: {
    height: '150px',
    borderRadius: '8px',
    background: 'var(--color-surface)',
    animation: 'pulse 1.5s infinite'
  }
};

export default SquadDashboard;
