import { TonClient, WalletContractV4, fromNano } from '@ton/ton';
import { Address, Cell, beginCell, Dictionary } from '@ton/core';
import { mnemonicToPrivateKey } from '@ton/crypto';

function normalizeTonNetwork(network) {
  if (!network) return 'testnet';
  const n = String(network).toLowerCase();
  if (n === 'mainnet') return 'mainnet';
  if (n === 'testnet') return 'testnet';
  return 'testnet';
}

function getTonEndpoint(network) {
  const n = normalizeTonNetwork(network);
  if (n === 'mainnet') return process.env.TON_MAINNET_ENDPOINT || process.env.TON_CENTER_MAINNET || 'https://toncenter.com/api/v2/jsonRPC';
  return process.env.TON_TESTNET_ENDPOINT || process.env.TON_CENTER_TESTNET || 'https://testnet.toncenter.com/api/v2/jsonRPC';
}

function getTonApiKey(network) {
  const n = normalizeTonNetwork(network);
  if (n === 'mainnet') return process.env.TON_CENTER_API_KEY_MAINNET || process.env.TON_API_KEY_MAINNET;
  return process.env.TON_CENTER_API_KEY_TESTNET || process.env.TON_API_KEY_TESTNET;
}

async function compileFuncSource(sourceCode) {
  let compileFunc;
  try {
    const mod = await import('@ton-community/func-js');
    compileFunc = mod.compileFunc || mod.default?.compileFunc || mod.default;
  } catch (err) {
    throw new Error('TON compiler dependency missing: @ton-community/func-js');
  }
  if (typeof compileFunc !== 'function') {
    throw new Error('TON compiler dependency loaded but compileFunc is not a function');
  }

  const sources = {
    // `func-js` resolves includes; keep a stable filename.
    'main.fc': sourceCode,
  };

  let result;
  try {
    result = await compileFunc({ sources });
  } catch (err) {
    // Some versions require explicit targets
    result = await compileFunc({ sources, targets: ['main.fc'] });
  }
  if (!result) throw new Error('TON compilation returned empty result');
  if (result.status === 'error') {
    throw new Error(result.message || 'TON compilation failed');
  }

  const codeBoc =
    result.codeBoc ||
    result.codeBocBase64 ||
    result.boc ||
    result.output?.codeBoc ||
    result.output?.boc;

  if (!codeBoc || typeof codeBoc !== 'string') {
    throw new Error('TON compiler did not return code BOC');
  }

  const codeCell = Cell.fromBoc(Buffer.from(codeBoc, 'base64'))[0];
  if (!codeCell) throw new Error('TON compiler returned invalid BOC');

  return { codeCell, codeBoc };
}

function prepareInitialData(contractData) {
  // Port of `server/services/tonService.js` prepareInitialData
  const beneficiariesDict = Dictionary.empty(Dictionary.Keys.Buffer(32), Dictionary.Values.Cell());
  (contractData.beneficiaries || []).forEach((beneficiary) => {
    const beneficiaryAddr = Address.parse(beneficiary.address);
    const share = Math.floor((beneficiary.percentage || 0) * 100); // 0-10000 basis points

    const addrCell = beginCell().storeAddress(beneficiaryAddr).endCell();
    const beneficiaryCell = beginCell().storeUint(share, 16).endCell();
    beneficiariesDict.set(addrCell.hash(), beneficiaryCell);
  });

  const assetsDict = Dictionary.empty(Dictionary.Keys.Buffer(32), Dictionary.Values.Cell());
  (contractData.assets || []).forEach((asset) => {
    const assetIdentifier = asset.identifier || asset.contractAddress || asset.tokenId || asset.name || '';
    const assetValue = asset.value || asset.amount || 0;

    const identifierBytes = Buffer.from(assetIdentifier);
    const identifierCell = beginCell();
    for (let i = 0; i < Math.min(identifierBytes.length, 127); i++) {
      identifierCell.storeUint(identifierBytes[i], 8);
    }
    const identifierHash = identifierCell.endCell().hash();

    const assetType = asset.type || 'native';
    const assetTypeBytes = Buffer.from(assetType);
    const assetCell = beginCell();
    for (let i = 0; i < Math.min(assetTypeBytes.length, 127); i++) {
      assetCell.storeUint(assetTypeBytes[i], 8);
    }
    assetCell.storeCoins(BigInt(Math.floor(assetValue * 1e9)));
    assetsDict.set(identifierHash, assetCell.endCell());
  });

  const beneficiariesCell = beginCell().storeDictDirect(beneficiariesDict).endCell();
  const assetsCell = beginCell().storeDictDirect(assetsDict).endCell();

  return beginCell()
    .storeAddress(Address.parse(contractData.ownerAddress))
    .storeUint(0, 32) // last_proof_of_life
    .storeUint(contractData.conditions?.timelock || 31536000, 32) // timelock_period
    .storeUint(0, 1) // is_activated
    .storeRef(beneficiariesCell)
    .storeRef(assetsCell)
    .endCell();
}

function calculateContractAddress(code, data, workchain = 0) {
  const stateInit = beginCell()
    .storeUint(0, 5)
    .storeUint(0, 2)
    .storeBit(1)
    .storeRef(code)
    .storeBit(1)
    .storeRef(data)
    .storeBit(0)
    .endCell();

  return new Address(workchain, stateInit.hash());
}

async function deployTon({ network, codeCell, initialData, deployerMnemonic }) {
  const endpoint = getTonEndpoint(network);
  const apiKey = getTonApiKey(network);
  const client = new TonClient({ endpoint, apiKey });

  const keyPair = await mnemonicToPrivateKey(deployerMnemonic.split(' '));
  const wallet = WalletContractV4.create({ workchain: 0, publicKey: keyPair.publicKey });
  const walletContract = client.open(wallet);
  const walletSender = walletContract.sender(keyPair.secretKey);

  const contractAddress = calculateContractAddress(codeCell, initialData);

  // Deploy init op code (matches generator contract expectations)
  const body = beginCell().storeUint(1, 32).storeUint(0, 64).endCell();

  // Conservative deploy value: 0.1 TON
  const value = BigInt(0.1 * 1e9);

  const balance = await walletContract.getBalance();
  if (balance < value) {
    throw new Error(`Insufficient deployer balance. Have ${fromNano(balance)} TON, need at least 0.1 TON`);
  }

  const tx = await walletSender.send({
    to: contractAddress,
    value,
    body,
    init: { code: codeCell, data: initialData },
  });

  const explorerUrl =
    normalizeTonNetwork(network) === 'mainnet'
      ? `https://tonscan.org/address/${contractAddress.toString()}`
      : `https://testnet.tonscan.org/address/${contractAddress.toString()}`;

  return {
    contractAddress: contractAddress.toString(),
    transactionHash: tx?.toString?.() || String(tx),
    explorerUrl,
    network: normalizeTonNetwork(network),
  };
}

export async function tonHealth() {
  try {
    await import('@ton-community/func-js');
    return { ready: true, hasCompiler: true, hasDeployer: !!process.env.TON_DEPLOYER_MNEMONIC };
  } catch (err) {
    return { ready: false, hasCompiler: false, error: err?.message || String(err) };
  }
}

export async function compileAndDeployTon({ network, code, data, requestId }) {
  const n = normalizeTonNetwork(network);
  const { codeCell, codeBoc } = await compileFuncSource(code);

  // Default: compile only (return compiled cell base64)
  if (!data || data.action !== 'deploy') {
    return {
      network: n,
      compiledCodeBase64: codeBoc,
      deployed: false,
    };
  }

  const deployerMnemonic = process.env.TON_DEPLOYER_MNEMONIC;
  if (!deployerMnemonic) {
    throw new Error('TON_DEPLOYER_MNEMONIC is not configured');
  }

  const contractData = data.contractData;
  if (!contractData?.ownerAddress) {
    throw new Error('TON deploy requires data.contractData with ownerAddress/beneficiaries/assets');
  }

  const initialData = prepareInitialData(contractData);
  const deployed = await deployTon({ network: n, codeCell, initialData, deployerMnemonic });

  return {
    ...deployed,
    compiledCodeBase64: codeBoc,
    deployed: true,
    requestId,
  };
}


