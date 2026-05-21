// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title MockHeirToken
 * @notice Mock HEIR token for Base Sepolia testing
 * @dev Only for testnet use - mainnet will use Wormhole-bridged HEIR
 */
contract MockHeirToken is ERC20, Ownable {
    constructor() ERC20("HEIR Token (Test)", "HEIR") Ownable(msg.sender) {
        // Mint 1 billion tokens to deployer for testing
        _mint(msg.sender, 1_000_000_000 * 10**decimals());
    }

    /**
     * @notice Mint tokens (testnet only)
     * @param to Recipient address
     * @param amount Amount to mint
     */
    function mint(address to, uint256 amount) external onlyOwner {
        _mint(to, amount);
    }

    /**
     * @notice Faucet - anyone can get test tokens
     * @dev Mints 10,000 HEIR to caller
     */
    function faucet() external {
        _mint(msg.sender, 10_000 * 10**decimals());
    }
}
