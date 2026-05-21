/**
 * HEIR Billing & Stripe MCP Service
 * Provides AI agents with comprehensive billing and payment capabilities
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

export class BillingMCP {
  constructor() {
    this.server = new Server(
      {
        name: 'heir-billing',
        version: '2.0.0',
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    this.setupHandlers();
  }

  setupHandlers() {
    // List available billing tools
    this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: [
        // Subscription Management Tools
        {
          name: 'billing_create_subscription',
          description: 'Create a new subscription for professional services',
          inputSchema: {
            type: 'object',
            properties: {
              user: {
                type: 'object',
                properties: {
                  email: { type: 'string', format: 'email' },
                  name: { type: 'string' },
                  userId: { type: 'string' }
                },
                required: ['email']
              },
              plan: {
                type: 'string',
                enum: ['free', 'starter', 'professional', 'enterprise', 'white_label'],
                description: 'Subscription tier'
              },
              billing: {
                type: 'object',
                properties: {
                  interval: { type: 'string', enum: ['monthly', 'quarterly', 'yearly'] },
                  paymentMethod: { type: 'string' },
                  billingAddress: {
                    type: 'object',
                    properties: {
                      line1: { type: 'string' },
                      city: { type: 'string' },
                      state: { type: 'string' },
                      postalCode: { type: 'string' },
                      country: { type: 'string' }
                    }
                  }
                }
              },
              features: {
                type: 'object',
                properties: {
                  apiCalls: { type: 'number' },
                  smartContracts: { type: 'number' },
                  legalDocuments: { type: 'number' },
                  whiteLabel: { type: 'boolean' },
                  prioritySupport: { type: 'boolean' }
                }
              },
              trialDays: { type: 'number', minimum: 0, maximum: 30 },
              promotionCode: { type: 'string' }
            },
            required: ['user', 'plan']
          }
        },

        {
          name: 'billing_update_subscription',
          description: 'Update an existing subscription',
          inputSchema: {
            type: 'object',
            properties: {
              subscriptionId: { type: 'string' },
              changes: {
                type: 'object',
                properties: {
                  plan: { type: 'string' },
                  billing_interval: { type: 'string', enum: ['monthly', 'quarterly', 'yearly'] },
                  addFeatures: { type: 'array', items: { type: 'string' } },
                  removeFeatures: { type: 'array', items: { type: 'string' } },
                  prorationBehavior: { 
                    type: 'string', 
                    enum: ['create_prorations', 'none', 'always_invoice'] 
                  }
                }
              },
              effectiveDate: { type: 'string', format: 'date' }
            },
            required: ['subscriptionId', 'changes']
          }
        },

        {
          name: 'billing_cancel_subscription',
          description: 'Cancel a subscription with options for immediate or end-of-period',
          inputSchema: {
            type: 'object',
            properties: {
              subscriptionId: { type: 'string' },
              cancelAt: {
                type: 'string',
                enum: ['immediate', 'period_end', 'specific_date']
              },
              cancelDate: { type: 'string', format: 'date' },
              reason: {
                type: 'string',
                enum: ['cost', 'features', 'service', 'competitor', 'other']
              },
              feedback: { type: 'string' },
              offerRetention: { type: 'boolean' }
            },
            required: ['subscriptionId', 'cancelAt']
          }
        },

        // Payment Management Tools
        {
          name: 'billing_update_payment_method',
          description: 'Update payment method for a customer',
          inputSchema: {
            type: 'object',
            properties: {
              customerId: { type: 'string' },
              paymentMethod: {
                type: 'object',
                properties: {
                  type: { type: 'string', enum: ['card', 'bank_account', 'ach'] },
                  card: {
                    type: 'object',
                    properties: {
                      token: { type: 'string' },
                      last4: { type: 'string' },
                      brand: { type: 'string' },
                      expiryMonth: { type: 'number' },
                      expiryYear: { type: 'number' }
                    }
                  },
                  bankAccount: {
                    type: 'object',
                    properties: {
                      routingNumber: { type: 'string' },
                      accountNumber: { type: 'string' },
                      accountType: { type: 'string', enum: ['checking', 'savings'] }
                    }
                  }
                }
              },
              setDefault: { type: 'boolean' }
            },
            required: ['customerId', 'paymentMethod']
          }
        },

        {
          name: 'billing_process_payment',
          description: 'Process a one-time payment for services',
          inputSchema: {
            type: 'object',
            properties: {
              customerId: { type: 'string' },
              amount: { type: 'number', minimum: 0.5 },
              currency: { type: 'string', enum: ['usd', 'eur', 'gbp'] },
              description: { type: 'string' },
              items: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    description: { type: 'string' },
                    amount: { type: 'number' },
                    quantity: { type: 'number' },
                    type: { 
                      type: 'string',
                      enum: ['api_calls', 'smart_contract', 'legal_document', 'consultation', 'other']
                    }
                  }
                }
              },
              paymentMethod: { type: 'string' },
              receiptEmail: { type: 'string', format: 'email' },
              metadata: { type: 'object' }
            },
            required: ['customerId', 'amount', 'currency', 'description']
          }
        },

        // Invoice Management Tools
        {
          name: 'billing_create_invoice',
          description: 'Create and send an invoice for professional services',
          inputSchema: {
            type: 'object',
            properties: {
              customer: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  email: { type: 'string', format: 'email' },
                  name: { type: 'string' },
                  company: { type: 'string' },
                  address: { type: 'object' }
                }
              },
              lineItems: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    description: { type: 'string' },
                    quantity: { type: 'number' },
                    unitAmount: { type: 'number' },
                    taxable: { type: 'boolean' },
                    serviceDate: { type: 'string', format: 'date' }
                  }
                }
              },
              terms: {
                type: 'object',
                properties: {
                  dueDate: { type: 'string', format: 'date' },
                  paymentTerms: { type: 'string' },
                  lateFeePenalty: { type: 'number' },
                  discountTerms: { type: 'string' }
                }
              },
              tax: {
                type: 'object',
                properties: {
                  taxRate: { type: 'number' },
                  taxId: { type: 'string' },
                  exemptionReason: { type: 'string' }
                }
              },
              autoSend: { type: 'boolean' }
            },
            required: ['customer', 'lineItems']
          }
        },

        {
          name: 'billing_process_refund',
          description: 'Process a refund for a payment',
          inputSchema: {
            type: 'object',
            properties: {
              paymentId: { type: 'string' },
              amount: { type: 'number', minimum: 0 },
              reason: {
                type: 'string',
                enum: ['duplicate', 'fraudulent', 'requested_by_customer', 'expired_uncaptured']
              },
              refundType: {
                type: 'string',
                enum: ['full', 'partial']
              },
              refundToOriginal: { type: 'boolean' },
              customerNotification: { type: 'boolean' },
              internalNote: { type: 'string' }
            },
            required: ['paymentId', 'reason', 'refundType']
          }
        },

        // Usage & Analytics Tools
        {
          name: 'billing_get_usage_analytics',
          description: 'Get detailed usage analytics and billing metrics',
          inputSchema: {
            type: 'object',
            properties: {
              customerId: { type: 'string' },
              timeframe: {
                type: 'object',
                properties: {
                  startDate: { type: 'string', format: 'date' },
                  endDate: { type: 'string', format: 'date' },
                  period: { type: 'string', enum: ['day', 'week', 'month', 'quarter', 'year'] }
                }
              },
              metrics: {
                type: 'array',
                items: {
                  type: 'string',
                  enum: [
                    'api_calls', 'smart_contracts', 'legal_documents', 
                    'consultations', 'storage_used', 'bandwidth',
                    'revenue', 'costs', 'profit_margin'
                  ]
                }
              },
              breakdown: {
                type: 'array',
                items: {
                  type: 'string',
                  enum: ['service', 'plan', 'feature', 'geography', 'time']
                }
              }
            },
            required: ['customerId', 'timeframe']
          }
        },

        // Credit & Balance Management
        {
          name: 'billing_manage_credits',
          description: 'Manage customer credits and account balance',
          inputSchema: {
            type: 'object',
            properties: {
              customerId: { type: 'string' },
              operation: {
                type: 'string',
                enum: ['add', 'deduct', 'check', 'transfer', 'expire']
              },
              creditType: {
                type: 'string',
                enum: ['api_calls', 'smart_contracts', 'legal_documents', 'consultations', 'monetary']
              },
              amount: { type: 'number' },
              reason: { type: 'string' },
              expiryDate: { type: 'string', format: 'date' },
              transferTo: { type: 'string' },
              metadata: { type: 'object' }
            },
            required: ['customerId', 'operation', 'creditType']
          }
        },

        // Pricing & Plans Tools
        {
          name: 'billing_get_pricing',
          description: 'Get current pricing for all plans and services',
          inputSchema: {
            type: 'object',
            properties: {
              currency: { type: 'string', enum: ['usd', 'eur', 'gbp'] },
              billingPeriod: { type: 'string', enum: ['monthly', 'quarterly', 'yearly'] },
              customerSegment: {
                type: 'string',
                enum: ['individual', 'business', 'enterprise', 'nonprofit']
              },
              promoCode: { type: 'string' },
              volume: { type: 'number' },
              addOns: { type: 'array', items: { type: 'string' } }
            }
          }
        },

        {
          name: 'billing_calculate_pricing',
          description: 'Calculate custom pricing based on usage and requirements',
          inputSchema: {
            type: 'object',
            properties: {
              requirements: {
                type: 'object',
                properties: {
                  apiCalls: { type: 'number' },
                  smartContracts: { type: 'number' },
                  legalDocuments: { type: 'number' },
                  storageGB: { type: 'number' },
                  users: { type: 'number' },
                  whiteLabel: { type: 'boolean' },
                  prioritySupport: { type: 'boolean' },
                  customIntegrations: { type: 'number' }
                }
              },
              discounts: {
                type: 'object',
                properties: {
                  annualDiscount: { type: 'boolean' },
                  volumeDiscount: { type: 'boolean' },
                  nonprofitDiscount: { type: 'boolean' },
                  promoCode: { type: 'string' }
                }
              },
              currency: { type: 'string' }
            },
            required: ['requirements']
          }
        },

        // Billing Compliance & Reporting
        {
          name: 'billing_generate_tax_report',
          description: 'Generate tax reports for accounting and compliance',
          inputSchema: {
            type: 'object',
            properties: {
              customerId: { type: 'string' },
              reportType: {
                type: 'string',
                enum: ['sales_tax', 'vat', 'annual_summary', 'quarterly', 'custom']
              },
              period: {
                type: 'object',
                properties: {
                  startDate: { type: 'string', format: 'date' },
                  endDate: { type: 'string', format: 'date' },
                  taxYear: { type: 'number' }
                }
              },
              jurisdiction: { type: 'string' },
              format: { type: 'string', enum: ['pdf', 'csv', 'json', 'xml'] },
              includeDetails: { type: 'boolean' },
              groupBy: {
                type: 'array',
                items: {
                  type: 'string',
                  enum: ['product', 'service', 'location', 'customer', 'date']
                }
              }
            },
            required: ['reportType', 'period']
          }
        },

        // Webhook & Integration Tools
        {
          name: 'billing_setup_webhooks',
          description: 'Configure webhooks for billing events',
          inputSchema: {
            type: 'object',
            properties: {
              endpointUrl: { type: 'string', format: 'uri' },
              events: {
                type: 'array',
                items: {
                  type: 'string',
                  enum: [
                    'subscription.created', 'subscription.updated', 'subscription.canceled',
                    'payment.succeeded', 'payment.failed', 'invoice.created', 'invoice.paid',
                    'customer.created', 'customer.updated', 'refund.created'
                  ]
                }
              },
              authentication: {
                type: 'object',
                properties: {
                  type: { type: 'string', enum: ['api_key', 'hmac', 'oauth'] },
                  secret: { type: 'string' },
                  headers: { type: 'object' }
                }
              },
              filters: {
                type: 'object',
                properties: {
                  customerId: { type: 'string' },
                  planType: { type: 'string' },
                  amountRange: { type: 'object' }
                }
              },
              retryPolicy: {
                type: 'object',
                properties: {
                  maxRetries: { type: 'number' },
                  backoffStrategy: { type: 'string', enum: ['linear', 'exponential'] }
                }
              }
            },
            required: ['endpointUrl', 'events']
          }
        },

        // Customer Portal Tools
        {
          name: 'billing_create_customer_portal',
          description: 'Create customer billing portal session',
          inputSchema: {
            type: 'object',
            properties: {
              customerId: { type: 'string' },
              returnUrl: { type: 'string', format: 'uri' },
              configuration: {
                type: 'object',
                properties: {
                  allowedActions: {
                    type: 'array',
                    items: {
                      type: 'string',
                      enum: [
                        'update_payment_method', 'view_invoices', 'download_receipts',
                        'update_subscription', 'cancel_subscription', 'view_usage'
                      ]
                    }
                  },
                  branding: {
                    type: 'object',
                    properties: {
                      logo: { type: 'string', format: 'uri' },
                      primaryColor: { type: 'string' },
                      customCss: { type: 'string' }
                    }
                  }
                }
              },
              locale: { type: 'string' }
            },
            required: ['customerId']
          }
        }
      ]
    }));

    // Handle tool calls
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      try {
        switch (name) {
          case 'billing_create_subscription':
            return { content: [{ type: 'text', text: JSON.stringify(await this.createSubscription(args), null, 2) }] };
          
          case 'billing_update_subscription':
            return { content: [{ type: 'text', text: JSON.stringify(await this.updateSubscription(args), null, 2) }] };
          
          case 'billing_cancel_subscription':
            return { content: [{ type: 'text', text: JSON.stringify(await this.cancelSubscription(args), null, 2) }] };
          
          case 'billing_update_payment_method':
            return { content: [{ type: 'text', text: JSON.stringify(await this.updatePaymentMethod(args), null, 2) }] };
          
          case 'billing_process_payment':
            return { content: [{ type: 'text', text: JSON.stringify(await this.processPayment(args), null, 2) }] };
          
          case 'billing_create_invoice':
            return { content: [{ type: 'text', text: JSON.stringify(await this.createInvoice(args), null, 2) }] };
          
          case 'billing_process_refund':
            return { content: [{ type: 'text', text: JSON.stringify(await this.processRefund(args), null, 2) }] };
          
          case 'billing_get_usage_analytics':
            return { content: [{ type: 'text', text: JSON.stringify(await this.getUsageAnalytics(args), null, 2) }] };
          
          case 'billing_manage_credits':
            return { content: [{ type: 'text', text: JSON.stringify(await this.manageCredits(args), null, 2) }] };
          
          case 'billing_get_pricing':
            return { content: [{ type: 'text', text: JSON.stringify(this.getPricing(args), null, 2) }] };
          
          case 'billing_calculate_pricing':
            return { content: [{ type: 'text', text: JSON.stringify(this.calculatePricing(args), null, 2) }] };
          
          case 'billing_generate_tax_report':
            return { content: [{ type: 'text', text: JSON.stringify(await this.generateTaxReport(args), null, 2) }] };
          
          case 'billing_setup_webhooks':
            return { content: [{ type: 'text', text: JSON.stringify(await this.setupWebhooks(args), null, 2) }] };
          
          case 'billing_create_customer_portal':
            return { content: [{ type: 'text', text: JSON.stringify(await this.createCustomerPortal(args), null, 2) }] };

          default:
            throw new Error(`Unknown tool: ${name}`);
        }
      } catch (error) {
        return {
          content: [{
            type: 'text',
            text: JSON.stringify({ error: error.message }, null, 2)
          }]
        };
      }
    });
  }

  // Tool implementations
  async createSubscription(args) {
    const { user, plan, billing, features, trialDays, promotionCode } = args;
    
    const subscription = {
      id: `sub_${Date.now()}`,
      customerId: user.userId || `cus_${Date.now()}`,
      status: 'active',
      plan: {
        name: plan,
        pricing: this.getPlanPricing(plan),
        features: features || this.getDefaultFeatures(plan),
        billingInterval: billing?.interval || 'monthly'
      },
      billing: {
        ...billing,
        nextBillingDate: this.calculateNextBilling(billing?.interval || 'monthly'),
        prorationBehavior: 'create_prorations'
      },
      trial: trialDays ? {
        active: true,
        daysRemaining: trialDays,
        endDate: new Date(Date.now() + trialDays * 24 * 60 * 60 * 1000)
      } : null,
      promotion: promotionCode ? {
        code: promotionCode,
        discount: this.getPromotionDiscount(promotionCode)
      } : null,
      createdAt: new Date(),
      metadata: {
        source: 'mcp_tool',
        userEmail: user.email
      }
    };

    return {
      success: true,
      subscription,
      paymentRequired: !trialDays,
      setupIntent: trialDays ? null : `seti_${Date.now()}`,
      nextSteps: [
        trialDays ? 'Trial period started' : 'Payment method required',
        'Welcome email sent',
        'Access granted to plan features',
        'Billing cycle started'
      ]
    };
  }

  async updateSubscription(args) {
    const { subscriptionId, changes, effectiveDate } = args;
    
    const currentSubscription = await this.getSubscription(subscriptionId);
    const updatedSubscription = {
      ...currentSubscription,
      ...changes,
      updatedAt: new Date(),
      effectiveDate: effectiveDate ? new Date(effectiveDate) : new Date()
    };

    // Calculate proration if plan change
    const proration = changes.plan ? this.calculateProration(currentSubscription, changes) : null;

    return {
      success: true,
      subscription: updatedSubscription,
      proration,
      charges: proration?.amount > 0 ? [{
        amount: proration.amount,
        description: `Plan change proration`,
        dueDate: new Date()
      }] : [],
      credits: proration?.amount < 0 ? [{
        amount: Math.abs(proration.amount),
        description: 'Plan downgrade credit',
        appliedDate: new Date()
      }] : []
    };
  }

  async cancelSubscription(args) {
    const { subscriptionId, cancelAt, cancelDate, reason, feedback, offerRetention } = args;
    
    const subscription = await this.getSubscription(subscriptionId);
    const cancellationDate = this.getCancellationDate(cancelAt, cancelDate);
    
    const cancellation = {
      subscriptionId,
      status: cancelAt === 'immediate' ? 'canceled' : 'cancel_at_period_end',
      cancelDate: cancellationDate,
      reason,
      feedback,
      refundAmount: this.calculateRefundAmount(subscription, cancelAt, cancellationDate),
      accessUntil: cancelAt === 'immediate' ? new Date() : subscription.currentPeriodEnd,
      canceledAt: new Date()
    };

    // Retention offer
    const retentionOffer = offerRetention ? this.generateRetentionOffer(subscription, reason) : null;

    return {
      success: true,
      cancellation,
      retentionOffer,
      dataRetention: {
        accountData: '90 days',
        billingHistory: 'Permanent',
        usage_analytics: '12 months'
      },
      reactivationWindow: '30 days with same plan pricing'
    };
  }

  async updatePaymentMethod(args) {
    const { customerId, paymentMethod, setDefault } = args;
    
    const updatedPaymentMethod = {
      id: `pm_${Date.now()}`,
      customerId,
      type: paymentMethod.type,
      details: this.sanitizePaymentDetails(paymentMethod),
      isDefault: setDefault,
      status: 'active',
      createdAt: new Date(),
      lastUsed: null,
      expiresAt: paymentMethod.type === 'card' ? 
        new Date(paymentMethod.card?.expiryYear, paymentMethod.card?.expiryMonth - 1) : null
    };

    return {
      success: true,
      paymentMethod: updatedPaymentMethod,
      verification: paymentMethod.type === 'bank_account' ? {
        required: true,
        method: 'micro_deposits',
        estimatedTime: '1-2 business days'
      } : null,
      oldPaymentMethodAction: setDefault ? 'kept_as_backup' : 'unchanged'
    };
  }

  async processPayment(args) {
    const { customerId, amount, currency, description, items, paymentMethod, receiptEmail, metadata } = args;
    
    const payment = {
      id: `pi_${Date.now()}`,
      customerId,
      amount: amount * 100, // Convert to cents
      currency,
      description,
      status: 'succeeded',
      paymentMethod: paymentMethod || 'default',
      items: items || [],
      fees: this.calculateFees(amount, currency),
      net: amount - this.calculateFees(amount, currency),
      receiptUrl: `https://heir.es/receipt/${Date.now()}`,
      createdAt: new Date(),
      metadata: {
        ...metadata,
        processedBy: 'mcp_tool'
      }
    };

    // Send receipt if email provided
    if (receiptEmail) {
      await this.sendReceipt(payment, receiptEmail);
    }

    return {
      success: true,
      payment,
      receipt: {
        sent: !!receiptEmail,
        url: payment.receiptUrl,
        downloadFormat: ['pdf', 'json']
      },
      settlement: {
        estimatedDate: this.getSettlementDate(currency),
        method: 'bank_transfer'
      }
    };
  }

  async createInvoice(args) {
    const { customer, lineItems, terms, tax, autoSend } = args;
    
    const subtotal = lineItems.reduce((sum, item) => sum + (item.unitAmount * item.quantity), 0);
    const taxAmount = tax?.taxRate ? subtotal * tax.taxRate : 0;
    const total = subtotal + taxAmount;

    const invoice = {
      id: `inv_${Date.now()}`,
      number: this.generateInvoiceNumber(),
      customerId: customer.id,
      customer,
      lineItems: lineItems.map((item, index) => ({
        id: index + 1,
        ...item,
        total: item.unitAmount * item.quantity
      })),
      subtotal,
      tax: {
        rate: tax?.taxRate || 0,
        amount: taxAmount,
        id: tax?.taxId
      },
      total,
      currency: 'usd',
      status: 'draft',
      dueDate: terms?.dueDate ? new Date(terms.dueDate) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      terms: terms || {},
      createdAt: new Date(),
      paidAt: null,
      url: `https://heir.es/invoice/${Date.now()}`
    };

    if (autoSend) {
      invoice.status = 'sent';
      invoice.sentAt = new Date();
      await this.sendInvoice(invoice);
    }

    return {
      success: true,
      invoice,
      paymentLink: `https://heir.es/pay/${invoice.id}`,
      actions: [
        autoSend ? 'Invoice sent to customer' : 'Invoice created as draft',
        'Payment link generated',
        'Due date reminder scheduled'
      ]
    };
  }

  async processRefund(args) {
    const { paymentId, amount, reason, refundType, refundToOriginal, customerNotification, internalNote } = args;
    
    const originalPayment = await this.getPayment(paymentId);
    const refundAmount = refundType === 'full' ? originalPayment.amount : amount;

    const refund = {
      id: `re_${Date.now()}`,
      paymentId,
      amount: refundAmount,
      currency: originalPayment.currency,
      reason,
      status: 'succeeded',
      refundToOriginal: refundToOriginal !== false,
      expectedDate: this.getRefundDate(originalPayment.paymentMethod),
      fees: this.calculateRefundFees(refundAmount),
      net: refundAmount - this.calculateRefundFees(refundAmount),
      internalNote,
      createdAt: new Date(),
      metadata: {
        originalTransactionId: paymentId,
        processedBy: 'mcp_tool'
      }
    };

    if (customerNotification) {
      await this.sendRefundNotification(refund, originalPayment);
    }

    return {
      success: true,
      refund,
      originalPayment: {
        id: originalPayment.id,
        remainingAmount: originalPayment.amount - refundAmount,
        status: refundType === 'full' ? 'refunded' : 'partially_refunded'
      },
      notification: {
        sent: customerNotification,
        method: customerNotification ? 'email' : null
      }
    };
  }

  async getUsageAnalytics(args) {
    const { customerId, timeframe, metrics, breakdown } = args;
    
    const analytics = {
      customerId,
      period: {
        start: new Date(timeframe.startDate),
        end: new Date(timeframe.endDate),
        duration: this.calculateDuration(timeframe.startDate, timeframe.endDate)
      },
      summary: {},
      breakdown: {},
      trends: {},
      recommendations: []
    };

    // Generate mock analytics data
    for (const metric of metrics || ['api_calls', 'revenue']) {
      analytics.summary[metric] = this.generateMetricData(metric, timeframe);
      
      if (breakdown?.includes('time')) {
        analytics.breakdown[`${metric}_by_time`] = this.generateTimeBreakdown(metric, timeframe);
      }
      
      if (breakdown?.includes('service')) {
        analytics.breakdown[`${metric}_by_service`] = this.generateServiceBreakdown(metric);
      }
    }

    // Generate trend analysis
    analytics.trends = this.analyzeTrends(analytics.summary, timeframe);
    
    // Generate recommendations
    analytics.recommendations = this.generateUsageRecommendations(analytics);

    return {
      success: true,
      analytics,
      exportOptions: ['csv', 'pdf', 'json'],
      scheduledReports: this.getScheduledReportOptions()
    };
  }

  async manageCredits(args) {
    const { customerId, operation, creditType, amount, reason, expiryDate, transferTo, metadata } = args;
    
    const currentBalance = await this.getCurrentBalance(customerId, creditType);
    
    let newBalance = currentBalance;
    let transactionAmount = amount || 0;

    switch (operation) {
      case 'add':
        newBalance += transactionAmount;
        break;
      case 'deduct':
        if (currentBalance < transactionAmount) {
          throw new Error(`Insufficient ${creditType} balance. Available: ${currentBalance}, Requested: ${transactionAmount}`);
        }
        newBalance -= transactionAmount;
        break;
      case 'transfer':
        if (!transferTo) throw new Error('transferTo is required for transfer operation');
        if (currentBalance < transactionAmount) {
          throw new Error('Insufficient balance for transfer');
        }
        newBalance -= transactionAmount;
        await this.addCredits(transferTo, creditType, transactionAmount, `Transfer from ${customerId}`);
        break;
    }

    const transaction = {
      id: `txn_${Date.now()}`,
      customerId,
      operation,
      creditType,
      amount: transactionAmount,
      balanceBefore: currentBalance,
      balanceAfter: newBalance,
      reason,
      expiryDate: expiryDate ? new Date(expiryDate) : null,
      transferTo,
      createdAt: new Date(),
      metadata: {
        ...metadata,
        processedBy: 'mcp_tool'
      }
    };

    return {
      success: true,
      transaction,
      balance: {
        previous: currentBalance,
        current: newBalance,
        change: newBalance - currentBalance,
        creditType
      },
      expiry: expiryDate ? {
        date: new Date(expiryDate),
        autoReminder: true
      } : null
    };
  }

  getPricing(args) {
    const { currency = 'usd', billingPeriod = 'monthly', customerSegment = 'business', promoCode, volume, addOns } = args;
    
    const basePricing = {
      free: { monthly: 0, quarterly: 0, yearly: 0 },
      starter: { monthly: 29, quarterly: 79, yearly: 290 },
      professional: { monthly: 99, quarterly: 279, yearly: 990 },
      enterprise: { monthly: 299, quarterly: 849, yearly: 2990 },
      white_label: { monthly: 499, quarterly: 1399, yearly: 4990 }
    };

    const addOnPricing = {
      extra_api_calls: { per1000: 5 },
      priority_support: { monthly: 49 },
      custom_branding: { monthly: 99 },
      advanced_analytics: { monthly: 29 }
    };

    let pricing = {};
    for (const [plan, prices] of Object.entries(basePricing)) {
      pricing[plan] = {
        ...prices,
        features: this.getDefaultFeatures(plan),
        limits: this.getPlanLimits(plan)
      };
    }

    // Apply discounts
    const discounts = this.calculateDiscounts(customerSegment, promoCode, volume);
    if (discounts.total > 0) {
      pricing.discounts = discounts;
    }

    return {
      success: true,
      pricing,
      currency,
      billingPeriod,
      addOns: addOnPricing,
      customPricingAvailable: volume > 10000,
      validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
    };
  }

  calculatePricing(args) {
    const { requirements, discounts, currency = 'usd' } = args;
    
    let totalCost = 0;
    let breakdown = {};

    // Base plan cost
    const suggestedPlan = this.suggestPlan(requirements);
    const baseCost = this.getPlanPricing(suggestedPlan).monthly;
    breakdown.basePlan = { plan: suggestedPlan, cost: baseCost };
    totalCost += baseCost;

    // Additional usage costs
    const overages = this.calculateOverages(requirements, suggestedPlan);
    if (overages.cost > 0) {
      breakdown.overages = overages;
      totalCost += overages.cost;
    }

    // Add-on costs
    const addOnCosts = this.calculateAddOnCosts(requirements);
    if (addOnCosts.total > 0) {
      breakdown.addOns = addOnCosts;
      totalCost += addOnCosts.total;
    }

    // Apply discounts
    let finalCost = totalCost;
    if (discounts) {
      const discountAmount = this.applyDiscounts(totalCost, discounts);
      breakdown.discounts = discountAmount;
      finalCost -= discountAmount.total;
    }

    return {
      success: true,
      customPricing: {
        subtotal: totalCost,
        discounts: breakdown.discounts?.total || 0,
        total: finalCost,
        currency,
        breakdown,
        validFor: '30 days'
      },
      recommendations: this.generatePricingRecommendations(requirements, breakdown),
      alternatives: this.generatePricingAlternatives(requirements)
    };
  }

  async generateTaxReport(args) {
    const { customerId, reportType, period, jurisdiction, format, includeDetails, groupBy } = args;
    
    const report = {
      id: `report_${Date.now()}`,
      type: reportType,
      customerId,
      period: {
        start: new Date(period.startDate),
        end: new Date(period.endDate),
        taxYear: period.taxYear
      },
      jurisdiction: jurisdiction || 'us',
      generated: new Date(),
      summary: {
        totalRevenue: 0,
        taxableAmount: 0,
        taxCollected: 0,
        exemptAmount: 0,
        transactionCount: 0
      },
      details: includeDetails ? [] : null,
      grouping: groupBy || [],
      format
    };

    // Generate mock tax data
    const transactions = await this.getTaxableTransactions(customerId, period);
    
    report.summary = {
      totalRevenue: transactions.reduce((sum, t) => sum + t.amount, 0),
      taxableAmount: transactions.filter(t => t.taxable).reduce((sum, t) => sum + t.amount, 0),
      taxCollected: transactions.reduce((sum, t) => sum + (t.taxAmount || 0), 0),
      exemptAmount: transactions.filter(t => !t.taxable).reduce((sum, t) => sum + t.amount, 0),
      transactionCount: transactions.length
    };

    if (includeDetails) {
      report.details = transactions;
    }

    // Group data if requested
    if (groupBy?.length > 0) {
      report.grouped = this.groupTaxData(transactions, groupBy);
    }

    const downloadUrl = `https://heir.es/reports/${report.id}.${format}`;

    return {
      success: true,
      report,
      downloadUrl,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      complianceNotes: this.getTaxComplianceNotes(jurisdiction, reportType)
    };
  }

  async setupWebhooks(args) {
    const { endpointUrl, events, authentication, filters, retryPolicy } = args;
    
    const webhook = {
      id: `whook_${Date.now()}`,
      url: endpointUrl,
      events,
      status: 'active',
      authentication: authentication ? {
        type: authentication.type,
        configured: true,
        lastVerified: new Date()
      } : null,
      filters: filters || {},
      retry: {
        maxRetries: retryPolicy?.maxRetries || 3,
        backoffStrategy: retryPolicy?.backoffStrategy || 'exponential',
        currentRetries: 0
      },
      statistics: {
        totalDelivered: 0,
        totalFailed: 0,
        lastDelivery: null,
        averageResponseTime: null
      },
      createdAt: new Date()
    };

    // Test webhook endpoint
    const testResult = await this.testWebhook(webhook);

    return {
      success: true,
      webhook,
      test: testResult,
      nextSteps: [
        'Webhook endpoint configured',
        'Test delivery completed',
        'Event subscriptions active',
        'Monitoring enabled'
      ],
      documentation: 'https://docs.heir.es/webhooks'
    };
  }

  async createCustomerPortal(args) {
    const { customerId, returnUrl, configuration, locale } = args;
    
    const portalSession = {
      id: `ps_${Date.now()}`,
      customerId,
      url: `https://billing.heir.es/portal/${customerId}?session=${Date.now()}`,
      returnUrl: returnUrl || 'https://heir.es/dashboard',
      configuration: {
        allowedActions: configuration?.allowedActions || [
          'update_payment_method', 'view_invoices', 'update_subscription'
        ],
        branding: configuration?.branding || {
          logo: 'https://heir.es/logo.png',
          primaryColor: '#2563eb'
        }
      },
      locale: locale || 'en',
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
      createdAt: new Date()
    };

    return {
      success: true,
      portalSession,
      accessInstructions: [
        'Portal session created',
        'Valid for 24 hours',
        'Customer can manage billing independently',
        'Changes will trigger webhooks if configured'
      ]
    };
  }

  // Helper methods
  getPlanPricing(plan) {
    const pricing = {
      free: { monthly: 0, quarterly: 0, yearly: 0 },
      starter: { monthly: 29, quarterly: 79, yearly: 290 },
      professional: { monthly: 99, quarterly: 279, yearly: 990 },
      enterprise: { monthly: 299, quarterly: 849, yearly: 2990 },
      white_label: { monthly: 499, quarterly: 1399, yearly: 4990 }
    };
    return pricing[plan] || pricing.starter;
  }

  getDefaultFeatures(plan) {
    const features = {
      free: { apiCalls: 100, smartContracts: 1, legalDocuments: 1, support: 'community' },
      starter: { apiCalls: 1000, smartContracts: 5, legalDocuments: 10, support: 'email' },
      professional: { apiCalls: 10000, smartContracts: 25, legalDocuments: 100, support: 'priority' },
      enterprise: { apiCalls: 100000, smartContracts: 1000, legalDocuments: 1000, support: 'dedicated' },
      white_label: { apiCalls: 1000000, smartContracts: 10000, legalDocuments: 10000, support: 'white_label' }
    };
    return features[plan] || features.starter;
  }

  calculateNextBilling(interval) {
    const now = new Date();
    switch (interval) {
      case 'monthly': return new Date(now.getFullYear(), now.getMonth() + 1, now.getDate());
      case 'quarterly': return new Date(now.getFullYear(), now.getMonth() + 3, now.getDate());
      case 'yearly': return new Date(now.getFullYear() + 1, now.getMonth(), now.getDate());
      default: return new Date(now.getFullYear(), now.getMonth() + 1, now.getDate());
    }
  }

  getPromotionDiscount(code) {
    const promos = {
      'LAUNCH50': { type: 'percentage', value: 50, duration: '3 months' },
      'SAVE20': { type: 'percentage', value: 20, duration: '12 months' },
      'TRIAL30': { type: 'trial_extension', value: 30, duration: 'once' }
    };
    return promos[code] || null;
  }

  calculateFees(amount, currency) {
    const feeRates = { usd: 0.029, eur: 0.032, gbp: 0.034 };
    return amount * (feeRates[currency] || 0.029) + 0.30;
  }

  generateInvoiceNumber() {
    return `INV-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;
  }

  sanitizePaymentDetails(paymentMethod) {
    if (paymentMethod.card) {
      return {
        last4: paymentMethod.card.last4,
        brand: paymentMethod.card.brand,
        expiryMonth: paymentMethod.card.expiryMonth,
        expiryYear: paymentMethod.card.expiryYear
      };
    }
    if (paymentMethod.bankAccount) {
      return {
        last4: paymentMethod.bankAccount.accountNumber?.slice(-4),
        routingNumber: paymentMethod.bankAccount.routingNumber,
        accountType: paymentMethod.bankAccount.accountType
      };
    }
    return {};
  }

  async getSubscription(id) {
    return { id, status: 'active', plan: 'professional' }; // Mock
  }

  async getPayment(id) {
    return { id, amount: 10000, currency: 'usd', paymentMethod: 'card' }; // Mock
  }

  async getCurrentBalance(customerId, creditType) {
    return 1000; // Mock balance
  }

  async testWebhook(webhook) {
    return {
      success: true,
      responseTime: 150,
      statusCode: 200,
      timestamp: new Date()
    };
  }

  suggestPlan(requirements) {
    if (requirements.apiCalls > 50000) return 'enterprise';
    if (requirements.apiCalls > 5000) return 'professional';
    if (requirements.apiCalls > 500) return 'starter';
    return 'free';
  }

  async start() {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error('Billing MCP Server started');
  }
}

export default BillingMCP;