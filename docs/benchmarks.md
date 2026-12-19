# Contract operation benchmarks

The expensive paths to benchmark are `create_shipment` with the maximum
milestone count, `confirm_milestone` with a ten-payee split, and
`rebalance_milestones` with ten milestones. Run the ignored benchmark profile
from the contracts workspace and record the Soroban compute-unit output here
for each release candidate.

| Operation | Shape | Compute units | Release |
| --- | --- | --- | --- |
| `create_shipment` | maximum milestones | TBD | TBD |
| `confirm_milestone` | ten-payee split | TBD | TBD |
| `rebalance_milestones` | ten milestones | TBD | TBD |
