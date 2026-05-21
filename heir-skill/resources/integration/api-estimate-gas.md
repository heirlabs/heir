# API Reference: Gas Estimation

## Endpoints

### Estimate Deployment Gas

```http
POST /api/estimate-gas
```

Estimates gas cost for contract deployment.

### Get Current Gas Prices

```http
GET /api/gas-prices
```

Returns current gas prices across supported chains.

---

## Estimate Deployment Gas

### Request

```http
POST /api/estimate-gas
Authorization: Bearer YOUR_API_KEY
Content-Type: application/json
```

### Request Body

```json
{
  "chain": "ethereum",
  "contractType": "inheritance_vault",
  "configuration": {
    "framework": "islamic",
    "beneficiaries": 4,
    "deadManSwitch": true,
    "oracleIntegration": true,
    "multiSigEnabled": true,
    "signers": 3
  },
  "includeInitialization": true
}
```

### Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `chain` | string | Yes | Target blockchain |
| `contractType` | string | Yes | Contract type |
| `configuration` | object | Yes | Contract configuration |
| `includeInitialization` | boolean | No | Include init transaction gas |
| `gasPrice` | string | No | Override gas price (gwei) |

### Supported Chains

| Chain | Type | Native Token |
|-------|------|--------------|
| `ethereum` | EVM | ETH |
| `polygon` | EVM | MATIC |
| `arbitrum` | EVM L2 | ETH |
| `optimism` | EVM L2 | ETH |
| `base` | EVM L2 | ETH |
| `solana` | Non-EVM | SOL |
| `ton` | Non-EVM | TON |

### Contract Types

| Type | Description |
|------|-------------|
| `inheritance_vault` | Standard inheritance contract |
| `dynasty_trust` | Multi-generational trust |
| `waqf_endowment` | Islamic charitable endowment |
| `simple_distribution` | Basic distribution only |

### Response

```json
{
  "success": true,
  "data": {
    "chain": "ethereum",
    "contractType": "inheritance_vault",
    
    "deployment": {
      "gasUnits": 2450000,
      "gasPrice": {
        "slow": "25",
        "standard": "30",
        "fast": "40",
        "unit": "gwei"
      },
      "estimatedCost": {
        "slow": {
          "native": "0.06125",
          "usd": "142.50"
        },
        "standard": {
          "native": "0.0735",
          "usd": "171.00"
        },
        "fast": {
          "native": "0.098",
          "usd": "228.00"
        }
      }
    },
    
    "initialization": {
      "gasUnits": 150000,
      "estimatedCost": {
        "standard": {
          "native": "0.0045",
          "usd": "10.47"
        }
      }
    },
    
    "operations": {
      "checkIn": {
        "gasUnits": 45000,
        "estimatedCost": {
          "standard": {
            "native": "0.00135",
            "usd": "3.14"
          }
        }
      },
      "triggerDistribution": {
        "gasUnits": 250000,
        "estimatedCost": {
          "standard": {
            "native": "0.0075",
            "usd": "17.44"
          }
        }
      },
      "addBeneficiary": {
        "gasUnits": 65000,
        "estimatedCost": {
          "standard": {
            "native": "0.00195",
            "usd": "4.54"
          }
        }
      }
    },
    
    "total": {
      "deployment_plus_init": {
        "gasUnits": 2600000,
        "standard": {
          "native": "0.078",
          "usd": "181.47"
        }
      }
    },
    
    "breakdown": {
      "baseContract": 1800000,
      "beneficiarySlots": 400000,
      "deadManSwitch": 150000,
      "oracleIntegration": 75000,
      "multiSig": 25000
    },
    
    "recommendations": {
      "optimalTime": "weekends_utc_morning",
      "currentCongestion": "moderate",
      "waitForLowerGas": false
    },
    
    "metadata": {
      "ethPrice": 2326.50,
      "timestamp": "2024-01-15T10:30:00Z",
      "validFor": 300
    }
  }
}
```

---

## Get Current Gas Prices

### Request

```http
GET /api/gas-prices
Authorization: Bearer YOUR_API_KEY
```

### Query Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `chains` | string | all | Comma-separated chain list |
| `format` | string | detailed | `detailed` or `simple` |

### Response (Detailed)

```json
{
  "success": true,
  "data": {
    "ethereum": {
      "chain": "ethereum",
      "nativeToken": "ETH",
      "prices": {
        "slow": {
          "gwei": "22",
          "maxPriorityFee": "1",
          "maxFee": "25",
          "estimatedTime": "5-10 min"
        },
        "standard": {
          "gwei": "28",
          "maxPriorityFee": "2",
          "maxFee": "32",
          "estimatedTime": "1-3 min"
        },
        "fast": {
          "gwei": "38",
          "maxPriorityFee": "3",
          "maxFee": "45",
          "estimatedTime": "15-30 sec"
        },
        "instant": {
          "gwei": "50",
          "maxPriorityFee": "5",
          "maxFee": "60",
          "estimatedTime": "next block"
        }
      },
      "baseFee": "20",
      "pendingBlock": 19234567,
      "congestion": "moderate",
      "trend": "stable",
      "nativeTokenPrice": 2326.50
    },
    
    "polygon": {
      "chain": "polygon",
      "nativeToken": "MATIC",
      "prices": {
        "slow": {"gwei": "30", "estimatedTime": "30 sec"},
        "standard": {"gwei": "50", "estimatedTime": "15 sec"},
        "fast": {"gwei": "100", "estimatedTime": "5 sec"}
      },
      "congestion": "low",
      "nativeTokenPrice": 0.85
    },
    
    "arbitrum": {
      "chain": "arbitrum",
      "nativeToken": "ETH",
      "prices": {
        "slow": {"gwei": "0.1", "estimatedTime": "2 min"},
        "standard": {"gwei": "0.15", "estimatedTime": "30 sec"},
        "fast": {"gwei": "0.25", "estimatedTime": "10 sec"}
      },
      "l1DataFee": "0.0002 ETH",
      "congestion": "low",
      "nativeTokenPrice": 2326.50
    },
    
    "optimism": {
      "chain": "optimism",
      "nativeToken": "ETH",
      "prices": {
        "slow": {"gwei": "0.001", "estimatedTime": "2 min"},
        "standard": {"gwei": "0.002", "estimatedTime": "30 sec"},
        "fast": {"gwei": "0.005", "estimatedTime": "10 sec"}
      },
      "l1DataFee": "0.00015 ETH",
      "congestion": "low",
      "nativeTokenPrice": 2326.50
    },
    
    "base": {
      "chain": "base",
      "nativeToken": "ETH",
      "prices": {
        "slow": {"gwei": "0.001", "estimatedTime": "2 min"},
        "standard": {"gwei": "0.002", "estimatedTime": "30 sec"},
        "fast": {"gwei": "0.005", "estimatedTime": "10 sec"}
      },
      "l1DataFee": "0.00012 ETH",
      "congestion": "low",
      "nativeTokenPrice": 2326.50
    },
    
    "solana": {
      "chain": "solana",
      "nativeToken": "SOL",
      "prices": {
        "standard": {
          "lamports": 5000,
          "sol": "0.000005",
          "estimatedTime": "400ms"
        },
        "priority": {
          "lamports": 50000,
          "sol": "0.00005",
          "estimatedTime": "immediate"
        }
      },
      "congestion": "low",
      "nativeTokenPrice": 98.50
    },
    
    "ton": {
      "chain": "ton",
      "nativeToken": "TON",
      "prices": {
        "standard": {
          "nanoton": 50000000,
          "ton": "0.05",
          "estimatedTime": "5 sec"
        }
      },
      "congestion": "low",
      "nativeTokenPrice": 2.15
    }
  },
  "meta": {
    "timestamp": "2024-01-15T10:30:00Z",
    "validFor": 30,
    "sources": ["etherscan", "polygonscan", "arbiscan", "internal"]
  }
}
```

### Response (Simple)

```json
{
  "success": true,
  "data": {
    "ethereum": {"standard": "28 gwei", "usd_per_tx": "~$15"},
    "polygon": {"standard": "50 gwei", "usd_per_tx": "~$0.02"},
    "arbitrum": {"standard": "0.15 gwei", "usd_per_tx": "~$0.50"},
    "optimism": {"standard": "0.002 gwei", "usd_per_tx": "~$0.30"},
    "base": {"standard": "0.002 gwei", "usd_per_tx": "~$0.25"},
    "solana": {"standard": "0.000005 SOL", "usd_per_tx": "~$0.001"},
    "ton": {"standard": "0.05 TON", "usd_per_tx": "~$0.10"}
  }
}
```

---

## Cost Comparison

### Request

```http
POST /api/estimate-gas/compare
Authorization: Bearer YOUR_API_KEY
Content-Type: application/json
```

### Request Body

```json
{
  "contractType": "inheritance_vault",
  "configuration": {
    "framework": "common_law",
    "beneficiaries": 3,
    "deadManSwitch": true
  },
  "chains": ["ethereum", "polygon", "arbitrum", "optimism", "base"]
}
```

### Response

```json
{
  "success": true,
  "data": {
    "comparison": [
      {
        "chain": "base",
        "deploymentCost": {"native": "0.0002", "usd": "0.47"},
        "monthlyCost": {"native": "0.00006", "usd": "0.14"},
        "recommendation": "best_value",
        "tradeoffs": ["newer_chain", "coinbase_ecosystem"]
      },
      {
        "chain": "optimism",
        "deploymentCost": {"native": "0.0003", "usd": "0.70"},
        "monthlyCost": {"native": "0.00008", "usd": "0.19"},
        "recommendation": "excellent_value",
        "tradeoffs": ["proven_track_record"]
      },
      {
        "chain": "arbitrum",
        "deploymentCost": {"native": "0.0008", "usd": "1.86"},
        "monthlyCost": {"native": "0.0002", "usd": "0.47"},
        "recommendation": "good_value",
        "tradeoffs": ["highest_l2_tvl"]
      },
      {
        "chain": "polygon",
        "deploymentCost": {"native": "0.05", "usd": "0.04"},
        "monthlyCost": {"native": "0.01", "usd": "0.008"},
        "recommendation": "cheapest_absolute",
        "tradeoffs": ["separate_token", "different_security_model"]
      },
      {
        "chain": "ethereum",
        "deploymentCost": {"native": "0.078", "usd": "181.47"},
        "monthlyCost": {"native": "0.002", "usd": "4.65"},
        "recommendation": "highest_security",
        "tradeoffs": ["most_expensive", "most_battle_tested"]
      }
    ],
    
    "recommendation": {
      "bestOverall": "base",
      "bestSecurity": "ethereum",
      "bestValue": "polygon",
      "reasoning": "For most users, L2s provide the best balance of security and cost."
    }
  }
}
```

---

## Code Examples

### JavaScript - Estimate and Compare

```javascript
const estimateDeployment = async (chain, beneficiaries) => {
  const response = await fetch('https://api.heir.es/v1/estimate-gas', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      chain,
      contractType: 'inheritance_vault',
      configuration: {
        framework: 'islamic',
        beneficiaries: beneficiaries.length,
        deadManSwitch: true,
        oracleIntegration: true
      }
    })
  });
  
  return response.json();
};

// Compare costs across chains
const compareChains = async () => {
  const chains = ['ethereum', 'polygon', 'arbitrum', 'base'];
  const estimates = await Promise.all(
    chains.map(chain => estimateDeployment(chain, beneficiaries))
  );
  
  return estimates.sort((a, b) => 
    parseFloat(a.data.total.standard.usd) - 
    parseFloat(b.data.total.standard.usd)
  );
};
```

### Python - Monitor Gas Prices

```python
import requests
import time

def monitor_gas_prices(threshold_gwei=25):
    """Wait for gas prices to drop below threshold"""
    while True:
        response = requests.get(
            'https://api.heir.es/v1/gas-prices?chains=ethereum',
            headers={'Authorization': f'Bearer {API_KEY}'}
        )
        
        data = response.json()['data']['ethereum']
        current_gas = int(data['prices']['standard']['gwei'])
        
        print(f"Current gas: {current_gas} gwei")
        
        if current_gas <= threshold_gwei:
            print(f"Gas below {threshold_gwei}! Proceeding with deployment.")
            return current_gas
        
        time.sleep(60)  # Check every minute
```

### cURL - Quick Gas Check

```bash
# Get all gas prices
curl https://api.heir.es/v1/gas-prices \
  -H "Authorization: Bearer YOUR_API_KEY"

# Get specific chain
curl "https://api.heir.es/v1/gas-prices?chains=ethereum,polygon&format=simple" \
  -H "Authorization: Bearer YOUR_API_KEY"
```

---

## L2 Considerations

### L1 Data Fees

L2 chains (Arbitrum, Optimism, Base) have two cost components:

1. **L2 Execution Fee:** Paid to L2 sequencer (very low)
2. **L1 Data Fee:** Paid to post data to Ethereum (variable)

```json
{
  "arbitrum": {
    "l2ExecutionCost": "0.00001 ETH",
    "l1DataCost": "0.0002 ETH",
    "totalCost": "0.00021 ETH"
  }
}
```

### When to Use Each Chain

| Use Case | Recommended Chain | Reason |
|----------|-------------------|--------|
| High-value estate ($1M+) | Ethereum | Maximum security |
| Medium estate ($100K-$1M) | Arbitrum | Good security, lower cost |
| Small estate (<$100K) | Base/Optimism | Very low cost |
| Frequent check-ins | Polygon | Lowest per-tx cost |
| Solana ecosystem assets | Solana | Native integration |

---

## Rate Limits

| Endpoint | Free | Pro | Enterprise |
|----------|------|-----|------------|
| estimate-gas | 50/hr | 500/hr | 5000/hr |
| gas-prices | 100/hr | 1000/hr | 10000/hr |
| compare | 20/hr | 200/hr | 2000/hr |

---

## Webhooks (Enterprise)

Subscribe to gas price alerts:

```json
{
  "webhookUrl": "https://your-app.com/gas-alert",
  "events": ["gas.below_threshold"],
  "config": {
    "chain": "ethereum",
    "threshold": 20,
    "unit": "gwei"
  }
}
```
