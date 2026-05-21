const hre = require("hardhat");

async function main() {
  const network = hre.network.name;
  console.log(`\n🚀 Deploying HEIR contracts to ${network}...\n`);

  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying with account:", deployer.address);
  console.log("Account balance:", (await hre.ethers.provider.getBalance(deployer.address)).toString());

  // For testnet, we'll deploy a mock HEIR token first
  // For mainnet, use the bridged HEIR token address
  let heirTokenAddress;

  if (network === "base-sepolia" || network === "hardhat" || network === "localhost") {
    // Deploy mock HEIR token for testing
    console.log("\n📦 Deploying Mock HEIR Token...");
    const MockToken = await hre.ethers.getContractFactory("MockHeirToken");
    const mockToken = await MockToken.deploy();
    await mockToken.waitForDeployment();
    heirTokenAddress = await mockToken.getAddress();
    console.log("Mock HEIR Token deployed to:", heirTokenAddress);
  } else if (network === "base") {
    // Use bridged HEIR token address on Base mainnet
    heirTokenAddress = process.env.BASE_HEIR_TOKEN_ADDRESS;
    if (!heirTokenAddress) {
      throw new Error("BASE_HEIR_TOKEN_ADDRESS not set for mainnet deployment");
    }
  } else {
    throw new Error(`Unsupported network: ${network}`);
  }

  // Deploy HeirStaking
  console.log("\n📦 Deploying HeirStaking...");
  const HeirStaking = await hre.ethers.getContractFactory("HeirStaking");
  const staking = await HeirStaking.deploy(heirTokenAddress);
  await staking.waitForDeployment();
  const stakingAddress = await staking.getAddress();
  console.log("HeirStaking deployed to:", stakingAddress);

  // Deploy HeirEstate
  console.log("\n📦 Deploying HeirEstate...");
  const HeirEstate = await hre.ethers.getContractFactory("HeirEstate");
  const estate = await HeirEstate.deploy();
  await estate.waitForDeployment();
  const estateAddress = await estate.getAddress();
  console.log("HeirEstate deployed to:", estateAddress);

  // Summary
  console.log("\n✅ Deployment Complete!");
  console.log("================================");
  console.log("Network:", network);
  console.log("HEIR Token:", heirTokenAddress);
  console.log("HeirStaking:", stakingAddress);
  console.log("HeirEstate:", estateAddress);
  console.log("================================");

  // Save deployment info
  const fs = require("fs");
  const deployments = {
    network,
    timestamp: new Date().toISOString(),
    deployer: deployer.address,
    contracts: {
      heirToken: heirTokenAddress,
      heirStaking: stakingAddress,
      heirEstate: estateAddress,
    },
  };

  fs.writeFileSync(
    `./deployments/${network}.json`,
    JSON.stringify(deployments, null, 2)
  );
  console.log(`\nDeployment info saved to ./deployments/${network}.json`);

  // Verification instructions
  if (network !== "hardhat") {
    console.log("\n📋 To verify contracts on Basescan:");
    console.log(`npx hardhat verify --network ${network} ${stakingAddress} "${heirTokenAddress}"`);
    console.log(`npx hardhat verify --network ${network} ${estateAddress}`);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
