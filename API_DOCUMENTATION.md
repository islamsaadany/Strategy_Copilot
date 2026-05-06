# API Documentation

## Base URL
- Development: `http://localhost:3000/api`
- Production: `https://your-app.vercel.app/api`

---

## Authentication
Currently no authentication. Authentication will be added in future phases.

---

## API Endpoints

### Health Check

#### GET `/health`
Check API health status

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2026-01-18T...",
  "service": "Strategic Planning API",
  "version": "1.0.0",
  "environment": "development"
}
```

---

## Projects

### GET `/projects`
List all projects

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "name": "Project Name",
      "description": "Project description",
      "status": "active",
      "createdAt": "2026-01-18T...",
      "updatedAt": "2026-01-18T..."
    }
  ]
}
```

### POST `/projects`
Create new project

**Request Body:**
```json
{
  "name": "Project Name",
  "description": "Optional description"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "name": "Project Name",
    "description": "Optional description",
    "status": "active",
    "createdAt": "2026-01-18T...",
    "updatedAt": "2026-01-18T..."
  }
}
```

### GET `/projects/[id]`
Get project details with counts

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "name": "Project Name",
    "description": null,
    "status": "active",
    "createdAt": "2026-01-18T...",
    "updatedAt": "2026-01-18T...",
    "settings": { ... },
    "foundationActive": { ... },
    "_count": {
      "foundationIterations": 3,
      "uploadedFiles": 5,
      "swotIterations": 2,
      ...
    }
  }
}
```

### PATCH `/projects/[id]`
Update project

**Request Body:**
```json
{
  "name": "Updated Name",
  "description": "Updated description",
  "status": "archived"
}
```

### DELETE `/projects/[id]`
Delete project and all related data

**Response:**
```json
{
  "success": true,
  "data": {
    "message": "Project deleted successfully"
  }
}
```

---

## Foundation (Phase 1)

### GET `/foundation/[projectId]`
Get all foundation iterations and current active selection

**Response:**
```json
{
  "success": true,
  "data": {
    "iterations": [
      {
        "id": "uuid",
        "projectId": "uuid",
        "version": 0,
        "whoWeAre": "Draft content...",
        "vision": "Draft vision...",
        "mission": "Draft mission...",
        "values": "Draft values...",
        "strategicPriorities": "Draft priorities...",
        "createdAt": "2026-01-18T..."
      },
      {
        "version": 1,
        "whoWeAre": "Refined content...",
        ...
      }
    ],
    "active": {
      "id": "uuid",
      "projectId": "uuid",
      "whoWeAreVersion": 1,
      "visionVersion": 0,
      "missionVersion": 1,
      "valuesVersion": 0,
      "prioritiesVersion": 1
    },
    "currentContent": {
      "whoWeAre": "Content from iteration 1",
      "vision": "Content from iteration 0",
      "mission": "Content from iteration 1",
      "values": "Content from iteration 0",
      "strategicPriorities": "Content from iteration 1"
    }
  }
}
```

### POST `/foundation/save`
Save or update iteration 0 (original draft)

**Request Body:**
```json
{
  "projectId": "uuid",
  "whoWeAre": "Draft who we are",
  "vision": "Draft vision",
  "mission": "Draft mission",
  "values": "Draft values",
  "strategicPriorities": "Draft priorities"
}
```

### POST `/foundation/refine`
Generate new iteration using AI

**Request Body:**
```json
{
  "projectId": "uuid"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "iteration": {
      "id": "uuid",
      "projectId": "uuid",
      "version": 1,
      "whoWeAre": "AI refined content...",
      ...
    },
    "message": "Created iteration 1"
  }
}
```

### POST `/foundation/apply`
Apply specific component from an iteration to active selection

**Request Body:**
```json
{
  "projectId": "uuid",
  "component": "whoWeAre",
  "version": 2
}
```

**Valid components:**
- `whoWeAre`
- `vision`
- `mission`
- `values`
- `strategicPriorities`

**Response:**
```json
{
  "success": true,
  "data": {
    "active": {
      "id": "uuid",
      "projectId": "uuid",
      "whoWeAreVersion": 2,
      ...
    },
    "message": "Applied whoWeAre from iteration 2"
  }
}
```

---

## Settings

### GET `/settings/[projectId]`
Get settings for a project (creates default if not exists)

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "projectId": "uuid",
    "generalInstructions": "AI instructions...",
    "phaseSettings": {
      "foundation": {
        "phase": "Phase instructions...",
        "whoWeAre": "Component instructions...",
        ...
      },
      ...
    },
    "createdAt": "2026-01-18T...",
    "updatedAt": "2026-01-18T..."
  }
}
```

### POST `/settings/save`
Save or update settings

**Request Body:**
```json
{
  "projectId": "uuid",
  "generalInstructions": "Updated instructions...",
  "phaseSettings": {
    "foundation": {
      "whoWeAre": "Updated component instructions..."
    }
  }
}
```

---

## Files (Phase 2)

### POST `/files/upload`
Upload file to Vercel Blob and extract text

**Request:** multipart/form-data
- `file`: File to upload (PDF, Excel, Word)
- `projectId`: Project ID

**Supported file types:**
- PDF: `application/pdf`
- Excel: `.xlsx`, `.xls`
- Word: `.docx`, `.doc` (extraction pending)

**Max file size:** 50MB

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "projectId": "uuid",
    "fileName": "document.pdf",
    "fileType": "application/pdf",
    "fileSize": "1234567",
    "blobUrl": "https://...",
    "extractedText": "Extracted content...",
    "uploadDate": "2026-01-18T..."
  }
}
```

### GET `/files/project/[projectId]`
List all files for a project

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "fileName": "document.pdf",
      "fileType": "application/pdf",
      "fileSize": "1234567",
      "blobUrl": "https://...",
      "uploadDate": "2026-01-18T..."
    }
  ]
}
```

### DELETE `/files/[id]`
Delete file from storage and database

**Response:**
```json
{
  "success": true,
  "data": {
    "message": "File deleted successfully"
  }
}
```

---

## SWOT Analysis (Phase 2)

### POST `/swot/generate`
Generate SWOT analysis from uploaded files using AI

**Request Body:**
```json
{
  "projectId": "uuid"
}
```

**Requirements:**
- At least one file must be uploaded for the project
- Files must have successfully extracted text

**Response:**
```json
{
  "success": true,
  "data": {
    "swot": {
      "id": "uuid",
      "projectId": "uuid",
      "version": 0,
      "strengths": [
        {
          "title": "Strong Digital Infrastructure",
          "description": "The organization has invested...",
          "evidence": "Referenced in IT Assessment Report"
        }
      ],
      "weaknesses": [...],
      "opportunities": [...],
      "threats": [...],
      "createdAt": "2026-01-18T..."
    },
    "message": "Generated SWOT analysis (version 0) from 3 document(s)"
  }
}
```

### GET `/swot/[projectId]`
Get all SWOT iterations for a project

**Response:**
```json
{
  "success": true,
  "data": {
    "iterations": [
      {
        "id": "uuid",
        "projectId": "uuid",
        "version": 0,
        "strengths": [...],
        "weaknesses": [...],
        "opportunities": [...],
        "threats": [...],
        "createdAt": "2026-01-18T..."
      }
    ],
    "count": 1
  }
}
```

---

## Strategy Selection (Phase 3)

Phase 3 generates 4 strategic components using AI based on SWOT and previous strategies:
1. **Corporate Strategy** - IFE/EFE Matrix & IE Matrix positioning
2. **Competitive Strategy** - SWOT Matrix with SO/WO/ST/WT strategies
3. **Directional Strategy** - Scoring table and year distribution
4. **Core Capabilities** - Required capabilities and development plan

### POST `/strategies/corporate/generate`
Generate Corporate Strategy from SWOT using AI

**Request Body:**
```json
{
  "projectId": "uuid"
}
```

**Requirements:**
- SWOT analysis must exist for the project

**Response:**
```json
{
  "success": true,
  "data": {
    "strategy": {
      "id": "uuid",
      "projectId": "uuid",
      "version": 0,
      "internalFactors": {
        "rating": 3.2,
        "factors": [
          {
            "factor": "Strong digital infrastructure",
            "weight": 0.15,
            "rating": 4,
            "weightedScore": 0.6,
            "type": "strength"
          }
        ]
      },
      "externalFactors": {
        "rating": 2.8,
        "factors": [...]
      },
      "ieMatrixPosition": "Cell V - Hold & Maintain",
      "ieMatrixDescription": "Organization should focus on...",
      "reasoning": "Based on the IFE score of 3.2...",
      "createdAt": "2026-01-18T..."
    },
    "message": "Generated Corporate Strategy (version 0)"
  }
}
```

### POST `/strategies/competitive/generate`
Generate Competitive Strategy (SWOT Matrix) from SWOT using AI

**Request Body:**
```json
{
  "projectId": "uuid"
}
```

**Requirements:**
- SWOT analysis must exist for the project

**Response:**
```json
{
  "success": true,
  "data": {
    "strategy": {
      "id": "uuid",
      "projectId": "uuid",
      "version": 0,
      "soStrategies": [
        {
          "strategy": "Leverage digital infrastructure to enter new markets",
          "strengths": ["Strong digital infrastructure", "Experienced team"],
          "opportunities": ["Growing demand for digital services"]
        }
      ],
      "woStrategies": [...],
      "stStrategies": [...],
      "wtStrategies": [...],
      "reasoning": "The SWOT Matrix analysis reveals...",
      "createdAt": "2026-01-18T..."
    },
    "message": "Generated Competitive Strategy (version 0)"
  }
}
```

### POST `/strategies/directional/generate`
Generate Directional Strategy from all previous strategies using AI

**Request Body:**
```json
{
  "projectId": "uuid"
}
```

**Requirements:**
- SWOT analysis must exist
- Corporate Strategy must exist
- Competitive Strategy must exist

**Response:**
```json
{
  "success": true,
  "data": {
    "strategy": {
      "id": "uuid",
      "projectId": "uuid",
      "version": 0,
      "directionCases": [
        {
          "direction": "Market Development",
          "description": "Expand into new geographic markets...",
          "rationale": "Strong internal capabilities support expansion..."
        }
      ],
      "scoringTable": {
        "criteria": [
          {
            "name": "Strategic Fit",
            "weight": 0.3,
            "scores": [9, 7, 5]
          }
        ],
        "directions": ["Market Development", "Product Development", "Diversification"],
        "totalScores": [8.2, 7.5, 6.1],
        "ranking": [1, 2, 3]
      },
      "yearDistribution": {
        "year1": {
          "directions": ["Market Development"],
          "focus": "Establish presence in 3 new markets..."
        },
        "year2": {...},
        "year3": {...}
      },
      "year1Summary": "Focus on market development through...",
      "year1Targets": [
        {
          "target": "Launch operations in 3 new countries",
          "kpis": ["Revenue from new markets: $5M", "Market share: 8%"]
        }
      ],
      "createdAt": "2026-01-18T..."
    },
    "message": "Generated Directional Strategy (version 0)"
  }
}
```

### POST `/strategies/capabilities/generate`
Generate Core Capabilities from all previous strategies using AI

**Request Body:**
```json
{
  "projectId": "uuid"
}
```

**Requirements:**
- SWOT analysis must exist
- Corporate Strategy must exist
- Competitive Strategy must exist
- Directional Strategy must exist

**Response:**
```json
{
  "success": true,
  "data": {
    "strategy": {
      "id": "uuid",
      "projectId": "uuid",
      "version": 0,
      "capabilities": [
        {
          "name": "Digital Platform Management",
          "description": "Ability to develop and maintain scalable digital platforms...",
          "currentLevel": "Developing",
          "requiredLevel": "Advanced",
          "gap": "Need to enhance cloud infrastructure and API management",
          "priority": "High"
        }
      ],
      "developmentPlan": {
        "immediate": [
          {
            "action": "Hire cloud architecture specialists",
            "timeline": "Q1 2026",
            "resources": "Budget: $200K, HR support"
          }
        ],
        "shortTerm": [...],
        "longTerm": [...]
      },
      "reasoning": "Based on the directional strategies focusing on...",
      "createdAt": "2026-01-18T..."
    },
    "message": "Generated Core Capabilities Strategy (version 0)"
  }
}
```

### GET `/strategies/[projectId]`
Get all strategy iterations for a project

**Response:**
```json
{
  "success": true,
  "data": {
    "corporate": [
      {
        "id": "uuid",
        "version": 0,
        "internalFactors": {...},
        "externalFactors": {...},
        "ieMatrixPosition": "Cell V - Hold & Maintain",
        "createdAt": "2026-01-18T..."
      }
    ],
    "competitive": [
      {
        "id": "uuid",
        "version": 0,
        "soStrategies": [...],
        "woStrategies": [...],
        "createdAt": "2026-01-18T..."
      }
    ],
    "directional": [
      {
        "id": "uuid",
        "version": 0,
        "directionCases": [...],
        "scoringTable": {...},
        "createdAt": "2026-01-18T..."
      }
    ],
    "capabilities": [
      {
        "id": "uuid",
        "version": 0,
        "capabilities": [...],
        "developmentPlan": {...},
        "createdAt": "2026-01-18T..."
      }
    ]
  }
}
```

---

## Objectives & Plans (Phase 4)

Phase 4 generates the final implementation components:
1. **Tactical Plans** - Detailed execution plans with initiatives, timelines, and resources
2. **Corporate Objectives** - SMART objectives with KPIs aligned to strategies

### POST `/plans/generate`
Generate Tactical Plans from all Phase 3 strategies using AI

**Request Body:**
```json
{
  "projectId": "uuid"
}
```

**Requirements:**
- All Phase 3 strategies must exist (Corporate, Competitive, Directional, Capabilities)

**Response:**
```json
{
  "success": true,
  "data": {
    "plans": {
      "id": "uuid",
      "projectId": "uuid",
      "version": 0,
      "plans": [
        {
          "name": "Digital Transformation Initiative",
          "description": "Comprehensive digital transformation program...",
          "objectives": [
            "Migrate 80% of services to cloud by Q4",
            "Implement API-first architecture"
          ],
          "initiatives": [
            {
              "initiative": "Cloud Migration Phase 1",
              "description": "Migrate customer-facing applications to AWS",
              "timeline": "Q1-Q2 2026",
              "owner": "CTO Office",
              "resources": "Budget: $500K, 5 engineers, AWS consultants",
              "kpis": [
                "Migration completion: 100%",
                "Downtime: < 2 hours total",
                "Cost savings: 30%"
              ]
            }
          ],
          "dependencies": ["Infrastructure upgrade", "Staff training"],
          "risks": ["Vendor lock-in", "Skills gap"],
          "priority": "High"
        }
      ],
      "reasoning": "Tactical plans derived from directional strategies focusing on...",
      "createdAt": "2026-01-19T..."
    },
    "message": "Generated Tactical Plans (version 0)"
  }
}
```

### GET `/plans/[projectId]`
Get all tactical plans iterations for a project

**Response:**
```json
{
  "success": true,
  "data": {
    "iterations": [
      {
        "id": "uuid",
        "projectId": "uuid",
        "version": 0,
        "plans": [...],
        "reasoning": "...",
        "createdAt": "2026-01-19T..."
      }
    ],
    "count": 1
  }
}
```

### POST `/objectives/generate`
Generate Corporate Objectives from all Phase 3 strategies using AI

**Request Body:**
```json
{
  "projectId": "uuid"
}
```

**Requirements:**
- All Phase 3 strategies must exist (Corporate, Competitive, Directional, Capabilities)

**Response:**
```json
{
  "success": true,
  "data": {
    "objectives": {
      "id": "uuid",
      "projectId": "uuid",
      "version": 0,
      "objectives": [
        {
          "category": "Financial",
          "objective": "Achieve 25% revenue growth year-over-year",
          "description": "Increase total revenue from $10M to $12.5M through market expansion and new product lines",
          "kpis": [
            {
              "name": "Annual Revenue",
              "target": "$12.5M",
              "baseline": "$10M (2025)",
              "timeline": "December 2026",
              "measurement": "Monthly financial reports"
            },
            {
              "name": "New Market Revenue",
              "target": "$2M",
              "baseline": "$0",
              "timeline": "December 2026",
              "measurement": "Regional sales tracking"
            }
          ],
          "strategicAlignment": "Supports Market Development from Directional Strategy",
          "owner": "CEO / CFO",
          "priority": "High"
        },
        {
          "category": "Customer",
          "objective": "Improve customer satisfaction score to 4.5/5",
          "description": "Enhance customer experience through digital transformation",
          "kpis": [
            {
              "name": "Net Promoter Score (NPS)",
              "target": "45+",
              "baseline": "32 (2025)",
              "timeline": "June 2026",
              "measurement": "Quarterly customer surveys"
            }
          ],
          "strategicAlignment": "Supports Digital Transformation tactical plan",
          "owner": "Chief Customer Officer",
          "priority": "High"
        },
        {
          "category": "Internal Process",
          "objective": "Reduce operational costs by 15%",
          "description": "Optimize processes through automation and cloud migration",
          "kpis": [...],
          "strategicAlignment": "Supports Corporate Strategy efficiency focus",
          "owner": "COO",
          "priority": "Medium"
        },
        {
          "category": "Learning & Growth",
          "objective": "Develop core digital capabilities across organization",
          "description": "Build internal expertise in cloud, AI, and data analytics",
          "kpis": [...],
          "strategicAlignment": "Addresses capability gaps from Phase 3",
          "owner": "CHRO",
          "priority": "High"
        }
      ],
      "reasoning": "Objectives aligned with Year 1 directional strategies and balanced across four perspectives...",
      "createdAt": "2026-01-19T..."
    },
    "message": "Generated Corporate Objectives (version 0)"
  }
}
```

### GET `/objectives/[projectId]`
Get all corporate objectives iterations for a project

**Response:**
```json
{
  "success": true,
  "data": {
    "iterations": [
      {
        "id": "uuid",
        "projectId": "uuid",
        "version": 0,
        "objectives": [...],
        "reasoning": "...",
        "createdAt": "2026-01-19T..."
      }
    ],
    "count": 1
  }
}
```

---

## Error Responses

All endpoints return errors in this format:

```json
{
  "success": false,
  "error": "Error message describing what went wrong"
}
```

**Common HTTP Status Codes:**
- `200` - Success
- `201` - Created
- `400` - Bad Request (validation error)
- `404` - Not Found
- `500` - Internal Server Error

---

## Testing with curl

### Create a project
```bash
curl -X POST http://localhost:3000/api/projects \
  -H "Content-Type: application/json" \
  -d '{"name":"Test Project","description":"Testing API"}'
```

### Save foundation draft
```bash
curl -X POST http://localhost:3000/api/foundation/save \
  -H "Content-Type: application/json" \
  -d '{
    "projectId":"<project-id>",
    "whoWeAre":"We are a consulting firm...",
    "vision":"To be the leading...",
    "mission":"Help organizations...",
    "values":"Integrity, Excellence...",
    "strategicPriorities":"Digital transformation..."
  }'
```

### Refine with AI
```bash
curl -X POST http://localhost:3000/api/foundation/refine \
  -H "Content-Type: application/json" \
  -d '{"projectId":"<project-id>"}'
```

### Apply a component
```bash
curl -X POST http://localhost:3000/api/foundation/apply \
  -H "Content-Type: application/json" \
  -d '{
    "projectId":"<project-id>",
    "component":"whoWeAre",
    "version":1
  }'
```

### Upload a file (Phase 2)
```bash
curl -X POST http://localhost:3000/api/files/upload \
  -F "file=@/path/to/document.pdf" \
  -F "projectId=<project-id>"
```

### List files
```bash
curl http://localhost:3000/api/files/project/<project-id>
```

### Generate SWOT from uploaded files
```bash
curl -X POST http://localhost:3000/api/swot/generate \
  -H "Content-Type: application/json" \
  -d '{"projectId":"<project-id>"}'
```

### Get all SWOT iterations
```bash
curl http://localhost:3000/api/swot/<project-id>
```

### Generate Corporate Strategy (Phase 3)
```bash
curl -X POST http://localhost:3000/api/strategies/corporate/generate \
  -H "Content-Type: application/json" \
  -d '{"projectId":"<project-id>"}'
```

### Generate Competitive Strategy (Phase 3)
```bash
curl -X POST http://localhost:3000/api/strategies/competitive/generate \
  -H "Content-Type: application/json" \
  -d '{"projectId":"<project-id>"}'
```

### Generate Directional Strategy (Phase 3)
```bash
curl -X POST http://localhost:3000/api/strategies/directional/generate \
  -H "Content-Type: application/json" \
  -d '{"projectId":"<project-id>"}'
```

### Generate Core Capabilities (Phase 3)
```bash
curl -X POST http://localhost:3000/api/strategies/capabilities/generate \
  -H "Content-Type: application/json" \
  -d '{"projectId":"<project-id>"}'
```

### Get all strategies for a project (Phase 3)
```bash
curl http://localhost:3000/api/strategies/<project-id>
```

### Generate Tactical Plans (Phase 4)
```bash
curl -X POST http://localhost:3000/api/plans/generate \
  -H "Content-Type: application/json" \
  -d '{"projectId":"<project-id>"}'
```

### Get all tactical plans (Phase 4)
```bash
curl http://localhost:3000/api/plans/<project-id>
```

### Generate Corporate Objectives (Phase 4)
```bash
curl -X POST http://localhost:3000/api/objectives/generate \
  -H "Content-Type: application/json" \
  -d '{"projectId":"<project-id>"}'
```

### Get all corporate objectives (Phase 4)
```bash
curl http://localhost:3000/api/objectives/<project-id>
```
