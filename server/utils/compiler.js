import solc from 'solc';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Compiles Solidity source code and returns the ABI and Bytecode.
 * Handles @openzeppelin imports.
 * 
 * @param {string} sourceCode 
 * @param {string} contractName 
 * @returns {Object} { abi, bytecode }
 */
export function compileSolidity(sourceCode, contractName = 'InheritanceContract') {
  const input = {
    language: 'Solidity',
    sources: {
      'Contract.sol': {
        content: sourceCode,
      },
    },
    settings: {
      outputSelection: {
        '*': {
          '*': ['abi', 'evm.bytecode'],
        },
      },
      optimizer: {
        enabled: true,
        runs: 200,
      },
    },
  };

  function findImports(importPath) {
    if (importPath.startsWith('@openzeppelin')) {
      const nodeModulesPath = path.resolve(__dirname, '../../node_modules', importPath);
      try {
        const content = fs.readFileSync(nodeModulesPath, 'utf8');
        return { contents: content };
      } catch (error) {
        return { error: 'File not found' };
      }
    }
    return { error: 'File not found' };
  }

  const output = JSON.parse(solc.compile(JSON.stringify(input), { import: findImports }));

  if (output.errors) {
    const errors = output.errors.filter((err) => err.severity === 'error');
    if (errors.length > 0) {
      throw new Error(`Compilation failed: ${errors.map((e) => e.message).join('\n')}`);
    }
  }

  const contract = output.contracts['Contract.sol'][contractName];
  
  return {
    abi: contract.abi,
    bytecode: contract.evm.bytecode.object,
  };
}

