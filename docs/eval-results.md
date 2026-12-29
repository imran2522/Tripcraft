# Grounding evaluation results

- Date: 2026-12-29T10:24:07.265Z
- Chat model: google: gemini-3.5-flash-lite
- Embedding model: gemini-embedding-2
- Sample size: 10 attempted of 10 selected
- This is a small, fixed sample of seeded-city briefs, not a broad quality benchmark.


| Brief | Days | Interests | Budget | Success rate | Schema/citation failures | Quota failures | Other failures | Failure details | Latency | Items with citations | Distinct sources/day | Retrieval top-5 expected-topic hit |
| --- | ---: | --- | --- | --- | ---: | ---: | ---: | --- | ---: | --- | ---: | --- |
| Istanbul street food | 2 | street food, historic neighborhoods | low | 0/1 (0.0%) | 0 | 0 | 1 | other: Failed after 3 attempts. Last error: AI_APICallError: This model is currently experiencing high demand. Spikes in demand are usually temporary. Please try again later. | 17621 ms | n/a | n/a | food: hit |
| Istanbul ferries | 4 | ferries, city views, local neighborhoods | mid | 1/1 (100.0%) | 0 | 0 | 0 | — | 13078 ms | 9/9 (100.0%) | 2.75 | transport: hit |
| Cappadocia landscapes | 1 | valley hikes, rock formations, photography | high | 1/1 (100.0%) | 0 | 0 | 0 | — | 10444 ms | 3/3 (100.0%) | 3.00 | sights: hit |
| Cappadocia village food | 3 | regional food, village life, easy walks | low | 1/1 (100.0%) | 0 | 0 | 0 | — | 14200 ms | 6/6 (100.0%) | 1.67 | food: hit |
| Lisbon bakeries | 2 | pastries, seafood, architecture | mid | 1/1 (100.0%) | 0 | 0 | 0 | — | 12466 ms | 8/8 (100.0%) | 3.50 | food: hit |
| Lisbon transit | 4 | historic trams, riverfront, markets | high | 1/1 (100.0%) | 0 | 0 | 0 | — | 5683 ms | 12/12 (100.0%) | 2.75 | transport: hit |
| Kyoto temples | 1 | temples, gardens, quiet walks | high | 1/1 (100.0%) | 0 | 0 | 0 | — | 10310 ms | 4/4 (100.0%) | 4.00 | sights: hit |
| Kyoto noodle shops | 3 | noodle shops, seasonal food, local markets | low | 1/1 (100.0%) | 0 | 0 | 0 | — | 8305 ms | 9/9 (100.0%) | 4.33 | food: hit |
| Cairo street food | 2 | street food, markets, ancient history | low | 1/1 (100.0%) | 0 | 0 | 0 | — | 5996 ms | 6/6 (100.0%) | 4.00 | food: hit |
| Cairo neighborhoods | 4 | neighborhoods, Nile views, local culture | high | 1/1 (100.0%) | 0 | 0 | 0 | — | 19069 ms | 11/11 (100.0%) | 2.25 | neighborhoods: hit |
| **Total** | — | — | — | **9/10 (90.0%)** | **0** | **0** | **1** | — | **p50 10444 ms; p95 19069 ms** | **68/68 (100.0%)** | **2.96** | **10/10 (100.0%)** |

Failure counts include schema/citation failures (`NoObjectGeneratedError` or `TypeValidationError`), quota failures (`isRateLimitError`), and all other failures. Failure details show the sanitized error message. Latency uses nearest-rank p50/p95 across attempted briefs. Source passages are distinct cited chunk IDs within each day, averaged across generated days. Retrieval hit rate uses only expected-topic briefs whose retrieval completed.
