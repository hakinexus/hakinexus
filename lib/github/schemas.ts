import { z } from 'zod';

export const dayQuerySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected date in YYYY-MM-DD format'),
  repo: z
    .string()
    .trim()
    .max(100)
    .regex(/^[a-zA-Z0-9._/-]*$/, 'Invalid repository filter')
    .optional(),
});

export const commitQuerySchema = z.object({
  repo: z
    .string()
    .trim()
    .min(3)
    .max(140)
    .regex(/^[a-zA-Z0-9._-]+\/[a-zA-Z0-9._-]+$/, 'Expected owner/repo format'),
  sha: z
    .string()
    .trim()
    .regex(/^[a-fA-F0-9]{7,40}$/, 'Expected git commit SHA'),
});

export const githubContributionDaySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  contributionCount: z.number().int().min(0),
});

const contributionCollectionSchema = z.object({
  totalCommitContributions: z.number().int().min(0),
  totalPullRequestContributions: z.number().int().min(0),
  totalPullRequestReviewContributions: z.number().int().min(0),
  totalIssueContributions: z.number().int().min(0),
  restrictedContributionsCount: z.number().int().min(0).optional(),
  contributionCalendar: z.object({
    totalContributions: z.number().int().min(0),
    weeks: z.array(
      z.object({
        contributionDays: z.array(githubContributionDaySchema),
      })
    ),
  }),
  commitContributionsByRepository: z
    .array(
      z.object({
        repository: z.object({
          name: z.string(),
          nameWithOwner: z.string().optional(),
          isPrivate: z.boolean().optional(),
        }),
        contributions: z.object({
          totalCount: z.number().int().min(0),
          nodes: z
            .array(
              z.object({
                occurredAt: z.string(),
                commitCount: z.number().int().min(0),
              })
            )
            .optional(),
        }),
      })
    )
    .optional(),
  pullRequestContributionsByRepository: z
    .array(
      z.object({
        repository: z.object({
          name: z.string(),
        }),
        contributions: z.object({
          totalCount: z.number().int().min(0),
          nodes: z
            .array(
              z.object({
                occurredAt: z.string(),
              })
            )
            .optional(),
        }),
      })
    )
    .optional(),
  pullRequestReviewContributionsByRepository: z
    .array(
      z.object({
        repository: z.object({
          name: z.string(),
        }),
        contributions: z.object({
          totalCount: z.number().int().min(0),
          nodes: z
            .array(
              z.object({
                occurredAt: z.string(),
              })
            )
            .optional(),
        }),
      })
    )
    .optional(),
  issueContributionsByRepository: z
    .array(
      z.object({
        repository: z.object({
          name: z.string(),
        }),
        contributions: z.object({
          totalCount: z.number().int().min(0),
          nodes: z
            .array(
              z.object({
                occurredAt: z.string(),
              })
            )
            .optional(),
        }),
      })
    )
    .optional(),
});

const commitHistoryNodeSchema = z.object({
  oid: z.string(),
  abbreviatedOid: z.string(),
  messageHeadline: z.string(),
  messageBody: z.string().nullable().optional(),
  committedDate: z.string(),
  url: z.string().url(),
  additions: z.number().int().min(0).optional(),
  deletions: z.number().int().min(0).optional(),
  changedFilesIfAvailable: z.number().int().min(0).nullable().optional(),
});

export const githubGraphQLResponseSchema = z.object({
  data: z.object({
    user: z.object({
      login: z.string(),
      name: z.string().nullable(),
      bio: z.string().nullable(),
      avatarUrl: z.string().url(),
      createdAt: z.string().optional(),
      followers: z.object({ totalCount: z.number().int().min(0) }),
      following: z.object({ totalCount: z.number().int().min(0) }),
      pinnedItems: z
        .object({
          nodes: z.array(
            z
              .object({
                name: z.string().optional(),
              })
              .nullable()
          ),
        })
        .optional(),
      repositories: z.object({
        totalCount: z.number().int().min(0),
        nodes: z.array(
          z.object({
            name: z.string(),
            nameWithOwner: z.string(),
            description: z.string().nullable(),
            url: z.string().url(),
            homepageUrl: z.string().nullable(),
            stargazerCount: z.number().int().min(0),
            forkCount: z.number().int().min(0),
            isArchived: z.boolean(),
            createdAt: z.string().optional(),
            pushedAt: z.string(),
            licenseInfo: z
              .object({
                spdxId: z.string().nullable().optional(),
                name: z.string().nullable().optional(),
              })
              .nullable()
              .optional(),
            issues: z.object({ totalCount: z.number().int().min(0) }).optional(),
            repositoryTopics: z
              .object({
                nodes: z.array(
                  z.object({
                    topic: z.object({ name: z.string() }),
                  })
                ),
              })
              .optional(),
            defaultBranchRef: z
              .object({
                name: z.string(),
                target: z
                  .object({
                    history: z
                      .object({
                        totalCount: z.number().int().min(0),
                        nodes: z.array(commitHistoryNodeSchema),
                      })
                      .optional(),
                  })
                  .nullable()
                  .optional(),
              })
              .nullable()
              .optional(),
            primaryLanguage: z
              .object({ name: z.string(), color: z.string().nullable() })
              .nullable(),
            languages: z.object({
              edges: z.array(
                z.object({
                  size: z.number().int().min(0),
                  node: z.object({ name: z.string(), color: z.string().nullable() }),
                })
              ),
            }),
          })
        ),
      }),
      y0: contributionCollectionSchema,
      y1: contributionCollectionSchema.optional(),
      y2: contributionCollectionSchema.optional(),
    }),
  }),
});

export const privateRepoNodeSchema = z.object({
  name: z.string(),
  description: z.string().nullable(),
  isPrivate: z.literal(true),
  isArchived: z.boolean(),
  createdAt: z.string().optional(),
  pushedAt: z.string(),
  licenseInfo: z
    .object({
      spdxId: z.string().nullable().optional(),
      name: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
  repositoryTopics: z
    .object({
      nodes: z.array(
        z.object({
          topic: z.object({ name: z.string() }),
        })
      ),
    })
    .optional(),
  primaryLanguage: z
    .object({ name: z.string(), color: z.string().nullable() })
    .nullable(),
  languages: z.object({
    edges: z.array(
      z.object({
        size: z.number().int().min(0),
        node: z.object({ name: z.string(), color: z.string().nullable() }),
      })
    ),
  }),
});

export const privateRepositoriesGraphQLResponseSchema = z.object({
  data: z.object({
    viewer: z.object({
      login: z.string(),
      repositories: z.object({
        totalCount: z.number().int().min(0),
        nodes: z.array(privateRepoNodeSchema),
      }),
    }),
  }),
});

export type ValidatedGitHubGraphQL = z.infer<typeof githubGraphQLResponseSchema>;
export type ValidatedContributionCollection = z.infer<typeof contributionCollectionSchema>;
export type ValidatedPrivateRepoNode = z.infer<typeof privateRepoNodeSchema>;
