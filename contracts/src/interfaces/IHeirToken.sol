// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

/**
 * @title IHeirToken
 * @notice Interface for the HEIR token (bridged from Solana via Wormhole)
 */
interface IHeirToken is IERC20 {
    /**
     * @notice Mint new tokens (only callable by bridge)
     * @param to Recipient address
     * @param amount Amount to mint
     */
    function mint(address to, uint256 amount) external;

    /**
     * @notice Burn tokens for bridging back to Solana
     * @param from Address to burn from
     * @param amount Amount to burn
     */
    function burn(address from, uint256 amount) external;

    /**
     * @notice Check if an address is a bridge
     * @param bridge Address to check
     * @return bool True if address is a bridge
     */
    function isBridge(address bridge) external view returns (bool);
}
