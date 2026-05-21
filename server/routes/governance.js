import express from 'express';
import mongoose from 'mongoose';
import { verifyAuth } from '../middleware/auth.js';
import { createLogger } from '../utils/logger.js';
import DAO from '../models/DAO.js';
import Proposal from '../models/Proposal.js';

const logger = createLogger('Governance');
const router = express.Router();

function isMember(dao, address) {
  return dao.members.some(m => m.address === address.toLowerCase());
}

function getMember(dao, address) {
  return dao.members.find(m => m.address === address.toLowerCase());
}

function getEffectiveVotingPower(dao, address) {
  const member = getMember(dao, address);
  if (!member) return 0;

  let power = member.votingWeight;

  const delegationsToMe = dao.delegations.filter(
    d => d.delegatee === address.toLowerCase()
  );
  for (const delegation of delegationsToMe) {
    const delegator = getMember(dao, delegation.delegator);
    if (delegator) power += delegator.votingWeight;
  }

  const myDelegation = dao.delegations.find(
    d => d.delegator === address.toLowerCase()
  );
  if (myDelegation) power -= member.votingWeight;

  return Math.max(0, power);
}

// ===== DAO CRUD =====

router.post('/dao/create', verifyAuth, async (req, res) => {
  const { name, description, votingPowerType, members, governanceParams, estateId, creatorAddress } = req.body;

  if (!name || !members || members.length === 0) {
    return res.status(400).json({ error: 'Name and at least one member required' });
  }

  const addresses = members.map(m => m.address.toLowerCase());
  if (new Set(addresses).size !== addresses.length) {
    return res.status(400).json({ error: 'Duplicate member addresses' });
  }

  const dao = new DAO({
    name: name.trim(),
    description: description || '',
    creatorAddress: (creatorAddress || req.user.wallets?.[0]?.address || '').toLowerCase(),
    votingPowerType: votingPowerType || 'equal',
    members: members.map(m => ({
      address: m.address.toLowerCase(),
      name: m.name || '',
      role: m.role || 'member',
      votingWeight: m.votingWeight,
      joinedAt: new Date(),
    })),
    governanceParams: governanceParams || {},
    estateId: estateId || null,
    treasury: { assets: [], totalValueUSD: 0, budgets: [], transactions: [] },
    delegations: [],
  });

  await dao.save();
  logger.info('DAO created', { daoId: dao._id, name, creator: dao.creatorAddress });
  return res.json({ success: true, id: dao._id, dao });
});

router.get('/dao/:daoId', verifyAuth, async (req, res) => {
  const { daoId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(daoId)) {
    return res.status(400).json({ error: 'Invalid DAO ID' });
  }

  const dao = await DAO.findById(daoId).lean();
  if (!dao) return res.status(404).json({ error: 'DAO not found' });

  return res.json({ ...dao, id: dao._id });
});

router.get('/dao/list/:owner', verifyAuth, async (req, res) => {
  const owner = req.params.owner.toLowerCase();
  const daos = await DAO.find({
    $or: [
      { creatorAddress: owner },
      { 'members.address': owner },
    ],
    status: 'active',
  }).sort({ createdAt: -1 }).lean();

  return res.json({ daos: daos.map(d => ({ ...d, id: d._id })) });
});

router.post('/dao/:daoId/update', verifyAuth, async (req, res) => {
  const { daoId } = req.params;
  const dao = await DAO.findById(daoId);
  if (!dao) return res.status(404).json({ error: 'DAO not found' });

  const callerAddress = (req.body.callerAddress || req.user.wallets?.[0]?.address || '').toLowerCase();
  const callerMember = getMember(dao, callerAddress);
  if (!callerMember || callerMember.role !== 'admin') {
    return res.status(403).json({ error: 'Only admin can update DAO config' });
  }

  const { governanceParams, name, description } = req.body;
  if (governanceParams) {
    dao.governanceParams = { ...dao.governanceParams.toObject(), ...governanceParams };
  }
  if (name) dao.name = name.trim();
  if (description !== undefined) dao.description = description;

  await dao.save();
  logger.info('DAO updated', { daoId });
  return res.json({ success: true, dao });
});

router.post('/dao/:daoId/dissolve', verifyAuth, async (req, res) => {
  const dao = await DAO.findById(req.params.daoId);
  if (!dao) return res.status(404).json({ error: 'DAO not found' });

  const callerAddress = (req.body.callerAddress || req.user.wallets?.[0]?.address || '').toLowerCase();
  const callerMember = getMember(dao, callerAddress);
  if (!callerMember || callerMember.role !== 'admin') {
    return res.status(403).json({ error: 'Only admin can dissolve DAO' });
  }

  dao.status = 'dissolved';
  await dao.save();
  logger.info('DAO dissolved', { daoId: dao._id });
  return res.json({ success: true });
});

router.get('/dao/:daoId/stats', verifyAuth, async (req, res) => {
  const dao = await DAO.findById(req.params.daoId).lean();
  if (!dao) return res.status(404).json({ error: 'DAO not found' });

  const proposalCount = await Proposal.countDocuments({ daoId: dao._id });
  const activeProposals = await Proposal.countDocuments({
    daoId: dao._id,
    executed: false,
    cancelled: false,
  });

  return res.json({
    memberCount: dao.members.length,
    proposalCount,
    activeProposals,
    treasuryValue: `$${(dao.treasury?.totalValueUSD || 0).toFixed(2)}`,
    votingPowerType: dao.votingPowerType,
    status: dao.status,
  });
});

router.post('/dao/:daoId/members/add', verifyAuth, async (req, res) => {
  const dao = await DAO.findById(req.params.daoId);
  if (!dao) return res.status(404).json({ error: 'DAO not found' });

  const { address, name, role, votingWeight } = req.body;
  if (!address) return res.status(400).json({ error: 'Member address required' });

  if (isMember(dao, address)) {
    return res.status(400).json({ error: 'Address is already a member' });
  }

  const weight = dao.votingPowerType === 'equal'
    ? 100 / (dao.members.length + 1)
    : (votingWeight || 0);

  dao.members.push({
    address: address.toLowerCase(),
    name: name || '',
    role: role || 'member',
    votingWeight: weight,
    joinedAt: new Date(),
  });

  if (dao.votingPowerType === 'equal') {
    const equalWeight = 100 / dao.members.length;
    dao.members.forEach(m => { m.votingWeight = equalWeight; });
  }

  await dao.save();
  return res.json({ success: true, members: dao.members });
});

router.post('/dao/:daoId/members/remove', verifyAuth, async (req, res) => {
  const dao = await DAO.findById(req.params.daoId);
  if (!dao) return res.status(404).json({ error: 'DAO not found' });

  const { address } = req.body;
  if (!address) return res.status(400).json({ error: 'Member address required' });

  if (dao.members.length <= 1) {
    return res.status(400).json({ error: 'Cannot remove last member' });
  }

  const idx = dao.members.findIndex(m => m.address === address.toLowerCase());
  if (idx === -1) return res.status(404).json({ error: 'Member not found' });

  dao.members.splice(idx, 1);

  if (dao.votingPowerType === 'equal') {
    const equalWeight = 100 / dao.members.length;
    dao.members.forEach(m => { m.votingWeight = equalWeight; });
  }

  dao.delegations = dao.delegations.filter(
    d => d.delegator !== address.toLowerCase() && d.delegatee !== address.toLowerCase()
  );

  await dao.save();
  return res.json({ success: true, members: dao.members });
});

// ===== PROPOSALS =====

router.post('/proposal/create', verifyAuth, async (req, res) => {
  const {
    daoId, title, description, type, category, proposerAddress,
    actions, votingPeriod, timelockDelay, quorumPercent, approvalThreshold,
    snapshotBlock,
  } = req.body;

  if (!daoId || !title || !description || !category) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const dao = await DAO.findById(daoId);
  if (!dao) return res.status(404).json({ error: 'DAO not found' });

  const proposer = (proposerAddress || '').toLowerCase();
  if (!isMember(dao, proposer)) {
    return res.status(403).json({ error: 'Only members can create proposals' });
  }

  const power = getEffectiveVotingPower(dao, proposer);
  if (power < dao.governanceParams.proposalThreshold) {
    return res.status(403).json({ error: 'Insufficient voting power to create proposal' });
  }

  const proposal = new Proposal({
    daoId: dao._id,
    title: title.trim(),
    description: description.trim(),
    type: type || 'standard',
    category,
    proposerAddress: proposer,
    actions: actions || [],
    votingPeriod: votingPeriod || dao.governanceParams.votingPeriod,
    votingDelay: dao.governanceParams.votingDelay || 0,
    timelockDelay: timelockDelay || 0,
    quorumPercent: quorumPercent || dao.governanceParams.quorum,
    approvalThreshold: approvalThreshold || 50,
    totalVotingPower: 100,
    snapshotBlock: snapshotBlock || null,
  });

  await proposal.save();
  logger.info('Proposal created', { proposalId: proposal._id, daoId, title });
  return res.json({ success: true, id: proposal._id, proposal });
});

router.get('/proposal/:proposalId', verifyAuth, async (req, res) => {
  const { proposalId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(proposalId)) {
    return res.status(400).json({ error: 'Invalid proposal ID' });
  }

  const proposal = await Proposal.findById(proposalId).lean();
  if (!proposal) return res.status(404).json({ error: 'Proposal not found' });

  return res.json({ ...proposal, id: proposal._id });
});

router.get('/proposals/:daoId', verifyAuth, async (req, res) => {
  const { daoId } = req.params;
  const { status, type, category, from, to, page = '1', limit = '25' } = req.query;

  const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 25, 1), 100);
  const safePage = Math.max(parseInt(page, 10) || 1, 1);

  const query = { daoId };
  if (type) query.type = type;
  if (category) query.category = category;

  if (status) {
    switch (status) {
      case 'active':
        query.executed = false;
        query.cancelled = false;
        break;
      case 'executed':
        query.executed = true;
        break;
      case 'cancelled':
        query.cancelled = true;
        break;
    }
  }

  if (from || to) {
    query.createdAt = {};
    if (from) query.createdAt.$gte = Math.floor(new Date(from).getTime() / 1000);
    if (to) query.createdAt.$lte = Math.floor(new Date(to).getTime() / 1000);
  }

  const [total, proposals] = await Promise.all([
    Proposal.countDocuments(query),
    Proposal.find(query)
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit)
      .lean(),
  ]);

  return res.json({
    page: safePage,
    limit: safeLimit,
    total,
    proposals: proposals.map(p => ({ ...p, id: p._id })),
  });
});

router.get('/proposal/:proposalId/votes', verifyAuth, async (req, res) => {
  const proposal = await Proposal.findById(req.params.proposalId).lean();
  if (!proposal) return res.status(404).json({ error: 'Proposal not found' });
  return res.json({ votes: proposal.votes || [] });
});

// ===== VOTING =====

router.post('/vote', verifyAuth, async (req, res) => {
  const { proposalId, voterAddress, vote, reason } = req.body;

  if (!proposalId || !voterAddress || !vote) {
    return res.status(400).json({ error: 'proposalId, voterAddress, and vote are required' });
  }

  if (!['for', 'against', 'abstain'].includes(vote)) {
    return res.status(400).json({ error: 'Vote must be: for, against, or abstain' });
  }

  const proposal = await Proposal.findById(proposalId);
  if (!proposal) return res.status(404).json({ error: 'Proposal not found' });

  if (proposal.executed || proposal.cancelled) {
    return res.status(400).json({ error: 'Proposal is no longer active' });
  }

  const now = Math.floor(Date.now() / 1000);
  const votingStart = proposal.createdAt + (proposal.votingDelay || 0);
  const votingEnd = votingStart + proposal.votingPeriod;

  if (now < votingStart) {
    return res.status(400).json({ error: 'Voting has not started yet' });
  }
  if (now > votingEnd) {
    return res.status(400).json({ error: 'Voting period has ended' });
  }

  const dao = await DAO.findById(proposal.daoId);
  if (!dao) return res.status(404).json({ error: 'DAO not found' });

  const voter = voterAddress.toLowerCase();
  if (!isMember(dao, voter)) {
    return res.status(403).json({ error: 'Only members can vote' });
  }

  const existingVote = proposal.votes.find(v => v.voterAddress === voter);
  if (existingVote) {
    return res.status(400).json({ error: 'Already voted on this proposal' });
  }

  const weight = getEffectiveVotingPower(dao, voter);
  if (weight <= 0) {
    return res.status(400).json({ error: 'No voting power (may have delegated)' });
  }

  proposal.votes.push({
    voterAddress: voter,
    vote,
    weight,
    reason: reason || '',
    timestamp: new Date(),
  });

  if (vote === 'for') proposal.votesFor += weight;
  else if (vote === 'against') proposal.votesAgainst += weight;
  else proposal.votesAbstain += weight;

  await proposal.save();
  logger.info('Vote cast', { proposalId, voter, vote, weight });
  return res.json({ success: true, vote: { voterAddress: voter, vote, weight } });
});

router.post('/delegate', verifyAuth, async (req, res) => {
  const { delegatorAddress, delegateeAddress, daoId } = req.body;

  if (!delegatorAddress || !delegateeAddress || !daoId) {
    return res.status(400).json({ error: 'delegatorAddress, delegateeAddress, and daoId required' });
  }

  const delegator = delegatorAddress.toLowerCase();
  const delegatee = delegateeAddress.toLowerCase();

  if (delegator === delegatee) {
    return res.status(400).json({ error: 'Cannot delegate to yourself' });
  }

  const dao = await DAO.findById(daoId);
  if (!dao) return res.status(404).json({ error: 'DAO not found' });

  if (!isMember(dao, delegator) || !isMember(dao, delegatee)) {
    return res.status(403).json({ error: 'Both addresses must be DAO members' });
  }

  dao.delegations = dao.delegations.filter(d => d.delegator !== delegator);
  dao.delegations.push({
    delegator,
    delegatee,
    daoId: dao._id,
    createdAt: new Date(),
  });

  await dao.save();
  logger.info('Delegation set', { delegator, delegatee, daoId });
  return res.json({ success: true });
});

router.post('/delegate/remove', verifyAuth, async (req, res) => {
  const { delegatorAddress, daoId } = req.body;
  const delegator = (delegatorAddress || '').toLowerCase();

  const dao = await DAO.findById(daoId);
  if (!dao) return res.status(404).json({ error: 'DAO not found' });

  dao.delegations = dao.delegations.filter(d => d.delegator !== delegator);
  await dao.save();

  return res.json({ success: true });
});

router.get('/voting/power', verifyAuth, async (req, res) => {
  const { address, daoId } = req.query;
  if (!address || !daoId) {
    return res.status(400).json({ error: 'address and daoId required' });
  }

  const dao = await DAO.findById(daoId).lean();
  if (!dao) return res.status(404).json({ error: 'DAO not found' });

  const member = getMember(dao, address);
  if (!member) return res.json({ power: 0, isDelegated: false });

  const power = getEffectiveVotingPower(dao, address);
  const myDelegation = dao.delegations.find(d => d.delegator === address.toLowerCase());
  const delegationsToMe = dao.delegations.filter(d => d.delegatee === address.toLowerCase());

  return res.json({
    power,
    baseWeight: member.votingWeight,
    delegatedTo: myDelegation?.delegatee || null,
    delegatedFrom: delegationsToMe.map(d => d.delegator),
    isDelegated: !!myDelegation,
  });
});

router.get('/voting/delegations', verifyAuth, async (req, res) => {
  const { address, daoId } = req.query;
  if (!address || !daoId) {
    return res.status(400).json({ error: 'address and daoId required' });
  }

  const dao = await DAO.findById(daoId).lean();
  if (!dao) return res.status(404).json({ error: 'DAO not found' });

  const addr = address.toLowerCase();
  const myDelegation = dao.delegations.find(d => d.delegator === addr);
  const delegationsToMe = dao.delegations.filter(d => d.delegatee === addr);

  return res.json({
    delegatedTo: myDelegation?.delegatee || null,
    delegatedFrom: delegationsToMe.map(d => d.delegator),
  });
});

router.get('/voting/history', verifyAuth, async (req, res) => {
  const { address, daoId } = req.query;
  if (!address || !daoId) {
    return res.status(400).json({ error: 'address and daoId required' });
  }

  const voter = address.toLowerCase();
  const proposals = await Proposal.find({ daoId }).sort({ createdAt: -1 }).limit(50).lean();

  const history = proposals.map(p => {
    const myVote = p.votes.find(v => v.voterAddress === voter);
    return {
      proposalId: p._id,
      title: p.title,
      type: p.type,
      createdAt: p.createdAt,
      hasVoted: !!myVote,
      vote: myVote?.vote || null,
      weight: myVote?.weight || null,
    };
  });

  return res.json({ proposals: history });
});

// ===== PROPOSAL EXECUTION =====

router.post('/proposal/:proposalId/queue', verifyAuth, async (req, res) => {
  const proposal = await Proposal.findById(req.params.proposalId);
  if (!proposal) return res.status(404).json({ error: 'Proposal not found' });

  if (proposal.executed || proposal.cancelled) {
    return res.status(400).json({ error: 'Proposal is already finalized' });
  }

  const now = Math.floor(Date.now() / 1000);
  const votingEnd = proposal.createdAt + (proposal.votingDelay || 0) + proposal.votingPeriod;
  if (now <= votingEnd) {
    return res.status(400).json({ error: 'Voting period has not ended' });
  }

  const totalVotes = proposal.votesFor + proposal.votesAgainst + proposal.votesAbstain;
  const quorumReached = (totalVotes / proposal.totalVotingPower) * 100 >= proposal.quorumPercent;
  if (!quorumReached) {
    return res.status(400).json({ error: 'Quorum not reached' });
  }

  const totalCast = proposal.votesFor + proposal.votesAgainst;
  const approvalPercent = totalCast > 0 ? (proposal.votesFor / totalCast) * 100 : 0;
  if (approvalPercent < proposal.approvalThreshold) {
    return res.status(400).json({ error: 'Approval threshold not met' });
  }

  proposal.queuedAt = now;
  await proposal.save();
  logger.info('Proposal queued', { proposalId: proposal._id });
  return res.json({ success: true, queuedAt: now });
});

router.post('/proposal/execute', verifyAuth, async (req, res) => {
  const { proposalId } = req.body;
  const proposal = await Proposal.findById(proposalId);
  if (!proposal) return res.status(404).json({ error: 'Proposal not found' });

  if (proposal.executed) return res.status(400).json({ error: 'Already executed' });
  if (proposal.cancelled) return res.status(400).json({ error: 'Proposal cancelled' });

  if (!proposal.queuedAt) {
    return res.status(400).json({ error: 'Proposal must be queued first' });
  }

  const now = Math.floor(Date.now() / 1000);
  const executeAfter = proposal.queuedAt + (proposal.timelockDelay || 0);
  if (now < executeAfter) {
    return res.status(400).json({ error: `Timelock active. Executable after ${new Date(executeAfter * 1000).toISOString()}` });
  }

  proposal.executed = true;
  proposal.executedAt = now;
  await proposal.save();
  logger.info('Proposal executed', { proposalId: proposal._id });
  return res.json({ success: true, executedAt: now });
});

router.post('/proposal/:proposalId/cancel', verifyAuth, async (req, res) => {
  const proposal = await Proposal.findById(req.params.proposalId);
  if (!proposal) return res.status(404).json({ error: 'Proposal not found' });

  if (proposal.executed) return res.status(400).json({ error: 'Cannot cancel executed proposal' });
  if (proposal.cancelled) return res.status(400).json({ error: 'Already cancelled' });

  const callerAddress = (req.body.callerAddress || '').toLowerCase();

  const dao = await DAO.findById(proposal.daoId);
  const isProposer = callerAddress === proposal.proposerAddress;
  const isGuardian = dao && getMember(dao, callerAddress)?.role === 'guardian';
  const isAdmin = dao && getMember(dao, callerAddress)?.role === 'admin';

  if (!isProposer && !isGuardian && !isAdmin) {
    return res.status(403).json({ error: 'Only proposer, guardian, or admin can cancel' });
  }

  proposal.cancelled = true;
  proposal.cancelledAt = Math.floor(Date.now() / 1000);
  await proposal.save();
  logger.info('Proposal cancelled', { proposalId: proposal._id, by: callerAddress });
  return res.json({ success: true });
});

// ===== TREASURY =====

router.get('/treasury/:daoId', verifyAuth, async (req, res) => {
  const dao = await DAO.findById(req.params.daoId).lean();
  if (!dao) return res.status(404).json({ error: 'DAO not found' });

  return res.json({
    assets: dao.treasury?.assets || [],
    totalValueUSD: dao.treasury?.totalValueUSD || 0,
    budgets: dao.treasury?.budgets || [],
  });
});

// BUG-003 fix: amount param was not validated, allowing NaN, Infinity, negative, and zero values to corrupt treasury balances.
router.post('/treasury/deposit', verifyAuth, async (req, res) => {
  const { daoId, asset, amount, depositorAddress } = req.body;

  const parsedAmount = parseFloat(amount);
  if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
    return res.status(400).json({ error: 'Amount must be a positive finite number' });
  }

  const dao = await DAO.findById(daoId);
  if (!dao) return res.status(404).json({ error: 'DAO not found' });

  const symbol = asset?.symbol || 'ETH';
  const existingAsset = dao.treasury.assets.find(
    a => a.symbol === symbol && (a.address || null) === (asset?.address || null)
  );

  if (existingAsset) {
    existingAsset.balance = (
      parseFloat(existingAsset.balance || '0') + parseFloat(amount)
    ).toString();
  } else {
    dao.treasury.assets.push({
      type: asset?.type || 'native',
      address: asset?.address || null,
      symbol,
      decimals: asset?.decimals || 18,
      balance: amount.toString(),
      valueUSD: 0,
    });
  }

  dao.treasury.transactions.push({
    type: 'deposit',
    amount: amount.toString(),
    symbol,
    from: (depositorAddress || '').toLowerCase(),
    to: 'treasury',
    timestamp: new Date(),
  });

  await dao.save();
  logger.info('Treasury deposit', { daoId, symbol, amount });
  return res.json({ success: true, treasury: dao.treasury });
});

// BUG-003 fix: amount param was not validated on withdrawals, same issue as deposits.
router.post('/treasury/withdraw', verifyAuth, async (req, res) => {
  const { daoId, asset, amount, recipient, proposalId } = req.body;

  const parsedAmount = parseFloat(amount);
  if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
    return res.status(400).json({ error: 'Amount must be a positive finite number' });
  }

  if (!proposalId) {
    return res.status(400).json({ error: 'Withdrawal requires an approved proposal' });
  }

  const proposal = await Proposal.findById(proposalId).lean();
  if (!proposal || !proposal.executed) {
    return res.status(400).json({ error: 'Proposal must be executed before withdrawal' });
  }

  const dao = await DAO.findById(daoId);
  if (!dao) return res.status(404).json({ error: 'DAO not found' });

  const symbol = asset?.symbol || 'ETH';
  const existingAsset = dao.treasury.assets.find(
    a => a.symbol === symbol && (a.address || null) === (asset?.address || null)
  );

  if (!existingAsset || parseFloat(existingAsset.balance || '0') < parseFloat(amount)) {
    return res.status(400).json({ error: 'Insufficient treasury balance' });
  }

  existingAsset.balance = (
    parseFloat(existingAsset.balance) - parseFloat(amount)
  ).toString();

  dao.treasury.transactions.push({
    type: 'withdrawal',
    amount: amount.toString(),
    symbol,
    from: 'treasury',
    to: (recipient || '').toLowerCase(),
    proposalId,
    timestamp: new Date(),
  });

  await dao.save();
  logger.info('Treasury withdrawal', { daoId, symbol, amount, recipient });
  return res.json({ success: true, treasury: dao.treasury });
});

router.get('/treasury/:daoId/balance', verifyAuth, async (req, res) => {
  const { assetAddress, assetType } = req.query;
  const dao = await DAO.findById(req.params.daoId).lean();
  if (!dao) return res.status(404).json({ error: 'DAO not found' });

  let asset;
  if (assetAddress) {
    asset = dao.treasury.assets.find(a => a.address === assetAddress);
  } else if (assetType) {
    asset = dao.treasury.assets.find(a => a.type === assetType);
  } else {
    asset = dao.treasury.assets.find(a => a.type === 'native');
  }

  return res.json({
    balance: asset?.balance || '0',
    symbol: asset?.symbol || 'ETH',
    valueUSD: asset?.valueUSD || 0,
  });
});

router.post('/treasury/:daoId/budget', verifyAuth, async (req, res) => {
  const { category, limit, proposalId } = req.body;
  if (!proposalId) {
    return res.status(400).json({ error: 'Budget changes require an approved proposal' });
  }

  const dao = await DAO.findById(req.params.daoId);
  if (!dao) return res.status(404).json({ error: 'DAO not found' });

  const existingBudgetIdx = dao.treasury.budgets.findIndex(b => b.category === category);
  if (existingBudgetIdx >= 0) {
    dao.treasury.budgets[existingBudgetIdx].limit = limit.toString();
    dao.treasury.budgets[existingBudgetIdx].proposalId = proposalId;
    dao.treasury.budgets[existingBudgetIdx].updatedAt = new Date();
  } else {
    dao.treasury.budgets.push({
      category,
      limit: limit.toString(),
      spent: '0',
      proposalId,
      updatedAt: new Date(),
    });
  }

  await dao.save();
  return res.json({ success: true, budgets: dao.treasury.budgets });
});

router.get('/treasury/:daoId/spending', verifyAuth, async (req, res) => {
  const { period = 'month' } = req.query;
  const dao = await DAO.findById(req.params.daoId).lean();
  if (!dao) return res.status(404).json({ error: 'DAO not found' });

  const now = new Date();
  let periodStart;
  if (period === 'week') periodStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  else if (period === 'year') periodStart = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
  else periodStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const withdrawals = (dao.treasury?.transactions || []).filter(
    tx => tx.type === 'withdrawal' && new Date(tx.timestamp) >= periodStart
  );

  const breakdown = {};
  let total = 0;
  for (const tx of withdrawals) {
    const amount = parseFloat(tx.amount) || 0;
    total += amount;
    const cat = tx.category || 'general';
    breakdown[cat] = (breakdown[cat] || 0) + amount;
  }

  return res.json({ total, breakdown, period, transactionCount: withdrawals.length });
});

router.get('/treasury/:daoId/transactions', verifyAuth, async (req, res) => {
  const { type, from, to, page = '1', limit = '25' } = req.query;
  const dao = await DAO.findById(req.params.daoId).lean();
  if (!dao) return res.status(404).json({ error: 'DAO not found' });

  let txs = dao.treasury?.transactions || [];

  if (type) txs = txs.filter(tx => tx.type === type);
  if (from) {
    const fromDate = new Date(from);
    txs = txs.filter(tx => new Date(tx.timestamp) >= fromDate);
  }
  if (to) {
    const toDate = new Date(to);
    txs = txs.filter(tx => new Date(tx.timestamp) <= toDate);
  }

  txs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 25, 1), 100);
  const safePage = Math.max(parseInt(page, 10) || 1, 1);
  const start = (safePage - 1) * safeLimit;

  return res.json({
    transactions: txs.slice(start, start + safeLimit),
    total: txs.length,
    page: safePage,
    limit: safeLimit,
  });
});

router.get('/treasury/:daoId/budgets', verifyAuth, async (req, res) => {
  const dao = await DAO.findById(req.params.daoId).lean();
  if (!dao) return res.status(404).json({ error: 'DAO not found' });
  return res.json({ budgets: dao.treasury?.budgets || [] });
});

export default router;
