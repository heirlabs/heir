import { Keypair } from '@solana/web3.js';
import bs58 from 'bs58';
import { spawn, exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import crypto from 'crypto';

const execAsync = promisify(exec);

function normalizeSolanaNetwork(network) {
  if (!network) return 'devnet';
  const n = String(network).toLowerCase();
  if (n === 'devnet' || n === 'testnet' || n === 'mainnet') return n;
  if (n === 'mainnet-beta') return 'mainnet';
  return 'devnet';
}

function getRpcUrl(network) {
  const n = normalizeSolanaNetwork(network);
  if (n === 'mainnet') return process.env.SOLANA_MAINNET_RPC || process.env.HELIUS_MAINNET_RPC || 'https://api.mainnet-beta.solana.com';
  if (n === 'testnet') return process.env.SOLANA_TESTNET_RPC || 'https://api.testnet.solana.com';
  return process.env.SOLANA_DEVNET_RPC || process.env.HELIUS_DEVNET_RPC || 'https://api.devnet.solana.com';
}

function getDeployerKeypair() {
  const key = process.env.SOLANA_DEPLOYER_PRIVATE_KEY;
  if (!key) return null;
  try {
    return Keypair.fromSecretKey(bs58.decode(key));
  } catch (err) {
    throw new Error('SOLANA_DEPLOYER_PRIVATE_KEY is not valid base58 secret key');
  }
}

async function runCmd(cmd, args, opts) {
  return await new Promise((resolve, reject) => {
    const child = spawn(cmd, args, opts);
    let stdout = '';
    let stderr = '';

    child.stdout.on('data', (d) => {
      stdout += d.toString();
    });
    child.stderr.on('data', (d) => {
      stderr += d.toString();
    });

    child.on('error', (err) => reject(err));
    child.on('close', (code) => {
      if (code === 0) return resolve({ stdout, stderr });
      return reject(new Error(`${cmd} ${args.join(' ')} failed (code ${code}): ${stderr || stdout}`));
    });
  });
}

async function createAnchorProject({ contractCode, programId, programKeypair, projectDir }) {
  // Minimal Anchor workspace layout (no `anchor init` needed)
  const programName = 'inheritance_contract';
  const programDir = path.join(projectDir, 'programs', programName);
  const programSrcDir = path.join(programDir, 'src');
  const targetDeployDir = path.join(projectDir, 'target', 'deploy');

  await fs.mkdir(programSrcDir, { recursive: true });
  await fs.mkdir(targetDeployDir, { recursive: true });

  // Program keypair (used for program account). MUST match `programId`.
  const programKeypairPath = path.join(targetDeployDir, `${programName}-keypair.json`);
  await fs.writeFile(programKeypairPath, JSON.stringify(Array.from(programKeypair.secretKey)));

  // Replace placeholder program ID (best effort)
  const updatedCode = contractCode
    .replace(/declare_id!\(\"YourProgramIdHere\"\);/g, `declare_id!(\"${programId}\");`)
    .replace(/declare_id!\(\"YourProgramIdHere\"\)/g, `declare_id!(\"${programId}\")`);

  await fs.writeFile(path.join(programSrcDir, 'lib.rs'), updatedCode);

  const workspaceCargoToml = `[workspace]
members = ["programs/*"]
resolver = "2"

[profile.release]
overflow-checks = true
lto = "fat"
codegen-units = 1

[profile.release.build-override]
opt-level = 3
incremental = false
codegen-units = 1
`;

  await fs.writeFile(path.join(projectDir, 'Cargo.toml'), workspaceCargoToml);

  const programCargoToml = `[package]
name = "${programName}"
version = "0.1.0"
description = "HEIR.ES Custom Inheritance Contract"
edition = "2021"

[lib]
crate-type = ["cdylib", "lib"]
name = "${programName}"

[features]
no-entrypoint = []
no-idl = []
no-log-ix-name = []
cpi = ["no-entrypoint"]
default = []

[dependencies]
anchor-lang = "0.29.0"
anchor-spl = "0.29.0"
`;

  await fs.writeFile(path.join(programDir, 'Cargo.toml'), programCargoToml);

  const anchorToml = `[features]
seeds = false
skip-lint = false

[programs.devnet]
${programName} = "${programId}"

[programs.testnet]
${programName} = "${programId}"

[programs.mainnet]
${programName} = "${programId}"

[provider]
cluster = "devnet"
wallet = "./deployer-keypair.json"
`;

  await fs.writeFile(path.join(projectDir, 'Anchor.toml'), anchorToml);
}

export async function solanaHealth() {
  const deployer = !!process.env.SOLANA_DEPLOYER_PRIVATE_KEY;
  const tools = { rust: false, solana: false, anchor: false };

  try {
    await execAsync('rustc --version');
    tools.rust = true;
  } catch {}

  try {
    await execAsync('solana --version');
    tools.solana = true;
  } catch {}

  try {
    await execAsync('anchor --version');
    tools.anchor = true;
  } catch {}

  return {
    ready: deployer && tools.anchor && tools.rust,
    hasDeployerKey: deployer,
    tools,
  };
}

export async function compileAndDeploySolana({ network, code, requestId }) {
  const n = normalizeSolanaNetwork(network);
  const deployer = getDeployerKeypair();
  if (!deployer) throw new Error('SOLANA_DEPLOYER_PRIVATE_KEY is not configured');

  const projectId = `solana-${requestId || crypto.randomBytes(6).toString('hex')}-${Date.now()}`;
  const projectDir = await fs.mkdtemp(path.join(os.tmpdir(), `heir-${projectId}-`));

  const programKeypair = Keypair.generate();
  const programId = programKeypair.publicKey.toBase58();

  // Write deployer wallet keypair (provider wallet / fee payer)
  const deployerKeyPath = path.join(projectDir, 'deployer-keypair.json');
  await fs.writeFile(deployerKeyPath, JSON.stringify(Array.from(deployer.secretKey)));

  try {
    await createAnchorProject({ contractCode: code, programId, programKeypair, projectDir });

    const rpcUrl = getRpcUrl(n);

    // Build
    await runCmd('anchor', ['build'], {
      cwd: projectDir,
      env: { ...process.env, ANCHOR_PROVIDER_URL: rpcUrl, ANCHOR_WALLET: deployerKeyPath, CARGO_TERM_COLOR: 'never' },
    });

    // Deploy
    const deploy = await runCmd('anchor', ['deploy', '--provider.cluster', n, '--provider.wallet', deployerKeyPath], {
      cwd: projectDir,
      env: { ...process.env, ANCHOR_PROVIDER_URL: rpcUrl, ANCHOR_WALLET: deployerKeyPath },
    });

    // Best-effort extraction (Anchor sometimes prints Program Id: ...)
    const match = deploy.stdout.match(/Program Id:\s*([A-Za-z0-9]+)/);
    const deployedProgramId = match?.[1] || programId;

    const explorerUrl =
      n === 'mainnet'
        ? `https://explorer.solana.com/address/${deployedProgramId}`
        : `https://explorer.solana.com/address/${deployedProgramId}?cluster=${n}`;

    return {
      programId: deployedProgramId,
      explorerUrl,
      network: n,
    };
  } finally {
    // Always remove deployer key file
    try {
      await fs.unlink(deployerKeyPath);
    } catch {}

    // Cleanup build dir unless explicitly disabled
    if (process.env.CLEANUP_BUILDS !== 'false') {
      try {
        await fs.rm(projectDir, { recursive: true, force: true });
      } catch {}
    }
  }
}


