# MORBID Actuarial AI Integration

## Overview

MORBID (MorbidCorp/MORBID-Actuarial-v010-Conversational) is an actuarial AI model that achieves 97.8% technical accuracy on actuarial exams. We've integrated it into HEIR.ES to provide life expectancy estimates and estate planning risk assessments.

**Status**: Infrastructure complete, API connection pending

---

## Current Implementation

### What's Built

| Component | Location | Status |
|-----------|----------|--------|
| ActuarialProfile Model | `server/models/ActuarialProfile.js` | ✅ Complete |
| MorbidClient Service | `server/services/morbidClient.js` | ✅ Complete |
| ActuarialService | `server/services/actuarialService.js` | ✅ Complete |
| API Routes | `server/routes/actuarial.js` | ✅ Complete |
| LifeExpectancyCard | `src/components/actuarial/` | ✅ Complete |
| RiskAssessment | `src/components/actuarial/` | ✅ Complete |
| ActuarialChat | `src/components/actuarial/` | ✅ Complete |
| ActuarialPage | `src/pages/ActuarialPage.jsx` | ✅ Complete |
| Wizard Step | `src/components/wizard/ActuarialAnalysis.jsx` | ✅ Complete |

### Current Behavior

The system currently operates in **local fallback mode**:

- Uses SSA 2024 mortality tables for baseline life expectancy
- Applies adjustment factors for:
  - Smoking status (-7 to 0 years)
  - Self-rated health (-7 to +3 years)
  - BMI (-6 to 0 years)
  - Education level (-2 to +2 years)
  - Income level (-3 to +2.5 years)
  - Marital status (-2 to +1.5 years)
  - Country of residence (-10 to +4 years)

This provides functional estimates without external API calls.

---

## Integration Options

### Option 1: morbid.ai Managed API (Recommended for Production)

**Pros**: No infrastructure, always updated, managed service
**Cons**: Recurring costs, data leaves servers, API dependency

**Configuration**:
```bash
MORBID_API_KEY=your_api_key_here
MORBID_API_URL=https://api.morbid.ai/v1
```

**Status**: Need to research API availability and pricing

**Action Items**:
- [ ] Check morbid.ai website for API access
- [ ] Request API documentation
- [ ] Evaluate pricing model
- [ ] Sign up for API access

### Option 2: HuggingFace Inference API

**Pros**: Quick setup, pay-per-use, no infrastructure
**Cons**: Rate limits, latency, requires HF account

**Configuration**:
```bash
HF_TOKEN=hf_your_token_here
```

**Model URL**: `https://api-inference.huggingface.co/models/MorbidCorp/MORBID-Actuarial-v010-Conversational`

**Action Items**:
- [ ] Create HuggingFace account
- [ ] Generate API token
- [ ] Test inference endpoint
- [ ] Evaluate response quality vs local fallback

### Option 3: Self-Hosted (Maximum Control)

**Pros**: Full control, data privacy, no recurring API costs
**Cons**: GPU infrastructure, maintenance, model updates

**Requirements**:
- GPU server (NVIDIA A100 recommended, or T4 minimum)
- ~7GB VRAM for inference
- Docker or Python environment

**Configuration**:
```bash
MORBID_SELF_HOST=true
MORBID_MODEL_PATH=/models/morbid-actuarial
```

**Action Items**:
- [ ] Evaluate GPU hosting options (Railway GPU, Render, AWS, etc.)
- [ ] Download model from HuggingFace
- [ ] Set up inference server (vLLM or transformers)
- [ ] Configure load balancing for production

---

## API Endpoints

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/actuarial/profile` | POST | Create actuarial profile |
| `/api/actuarial/profile` | GET | List user's profiles |
| `/api/actuarial/profile/:id` | GET | Get profile details |
| `/api/actuarial/profile/:id` | PUT | Update demographics |
| `/api/actuarial/profile/:id` | DELETE | Delete profile |
| `/api/actuarial/profile/:id/refresh` | POST | Recalculate profile |
| `/api/actuarial/quick-estimate` | POST | Fast estimate (no save) |
| `/api/actuarial/compare` | POST | Compare multiple profiles |
| `/api/actuarial/recommendations` | POST | Estate planning recommendations |
| `/api/actuarial/chat` | POST | Conversational AI |
| `/api/actuarial/chat/history/:id` | GET | Chat history |
| `/api/actuarial/consent-text` | GET | Get consent text |

---

## Data Model

### ActuarialProfile Schema

```javascript
{
  subjectType: 'user' | 'beneficiary',
  subjectId: ObjectId,
  ownerId: ObjectId,
  
  demographics: {
    birthDate: Date,
    gender: 'male' | 'female' | 'other',
    country: String,
    smokingStatus: 'never' | 'former' | 'current' | 'unknown',
    healthRating: 'excellent' | 'very_good' | 'good' | 'fair' | 'poor',
    bmi: Number,
    educationLevel: String,
    maritalStatus: String,
    incomeLevel: String
  },
  
  lifeExpectancy: {
    currentAge: Number,
    estimatedYears: Number,
    estimatedLifespan: Number,
    confidenceInterval: { low, high },
    factors: [{ factor, impact, confidence }]
  },
  
  riskAssessment: {
    overallRisk: 'low' | 'moderate' | 'high' | 'critical',
    overallScore: Number (0-100),
    categories: [...],
    recommendations: [...]
  },
  
  conversationHistory: [{ role, content, timestamp }]
}
```

---

## Privacy & Compliance

### Data Handling

1. **Minimal PII**: Only anonymized demographics sent to external APIs
2. **Encryption**: Profiles encrypted at rest
3. **Consent**: Explicit opt-in required with version tracking
4. **Deletion**: Users can delete profiles (GDPR compliant)

### Compliance Considerations

- **HIPAA-adjacent**: Health data requires careful handling
- **GDPR**: Right to deletion supported
- **No automated decisions**: Human review option for important decisions

---

## Frontend Integration Points

### Dashboard
- Link at `/actuarial` added to resources section

### Contract Wizard
- Optional step after beneficiary input (skippable)
- Auto-calculates testator life expectancy
- Optional deep-dive for beneficiaries

### Advisor Tools
- Actuarial tools card in `/community/advisors`
- Client portfolio overview (future)

---

## Future Enhancements

### Phase 2: Enhanced Calculations
- [ ] Support additional mortality tables (SOA CSO 2017, UK ONS)
- [ ] Add more demographic factors
- [ ] Regional mortality adjustments within countries

### Phase 3: Advisor Features
- [ ] Portfolio-wide actuarial dashboard
- [ ] Client comparison tools
- [ ] PDF report generation
- [ ] Bulk profile analysis

### Phase 4: Advanced AI Features
- [ ] Scenario modeling ("what if" analysis)
- [ ] Dynamic recalculation triggers
- [ ] Integration with contract generation
- [ ] Beneficiary order optimization

---

## Testing

### Local Testing
```bash
# Use dev bypass header
curl -X POST http://localhost:3001/api/actuarial/quick-estimate \
  -H "Content-Type: application/json" \
  -H "x-dev-bypass: true" \
  -d '{"demographics": {"birthDate": "1970-01-15", "gender": "male", "country": "US"}}'
```

### Expected Response
```json
{
  "success": true,
  "estimate": {
    "currentAge": 56,
    "estimatedYears": 23.5,
    "estimatedLifespan": 79.5,
    "confidenceInterval": { "low": 17.5, "high": 29.5 },
    "riskLevel": "moderate",
    "factors": [...],
    "dataQuality": "minimal"
  }
}
```

---

## Resources

- **HuggingFace Model**: https://huggingface.co/MorbidCorp/MORBID-Actuarial-v010-Conversational
- **morbid.ai**: https://morbid.ai (check for API access)
- **SSA Actuarial Tables**: https://www.ssa.gov/oact/STATS/table4c6.html

---

## Contact

For questions about this integration, refer to the HEIR.ES development team.

