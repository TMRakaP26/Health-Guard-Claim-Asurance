# HealthGuard diagrams

Editable diagram sources and rendered outputs for the HealthGuard claim assurance system. The
diagrams are derived from the implemented React SPA, Laravel API, policies, services, routes, and
schema. Evidence paths, modelling decisions, and limitations are recorded in
[diagram-notes.md](diagram-notes.md).

## Current diagrams

Six diagram types, seven outputs: Use Case is drawn twice (sea and fish level), as the task requires.

| Diagram | Source | SVG render | PNG preview | Scope |
|---|---|---|---|---|
| Use case, sea level | [use-case-sea-level.mmd](use-case-sea-level.mmd) | [SVG](use-case-sea-level.svg) | [PNG](use-case-sea-level.png) | Client and Analyst goals; Client on the left, Analyst on the right |
| Use case, fish level | [use-case-fish-level.mmd](use-case-fish-level.mmd) | [SVG](use-case-fish-level.svg) | [PNG](use-case-fish-level.png) | Behaviors included by Submit Claim, Decide Claim, and Request Additional Document |
| Activity, Submit Claim | [activity-diagram.mmd](activity-diagram.mmd) | [SVG](activity-diagram.svg) | [PNG](activity-diagram.png) | End-to-end client claim submission; Client and system swimlanes, validation and upload retry loops, `Claim` object node |
| Class | [class-diagram.mmd](class-diagram.mmd) | [SVG](class-diagram.svg) | [PNG](class-diagram.png) | Nine key domain classes in a compact top-to-bottom layout; associations, multiplicities, composition |
| Sequence, Decide Claim | [sequence-diagram.mmd](sequence-diagram.mmd) | [SVG](sequence-diagram.svg) | [PNG](sequence-diagram.png) | Analyst decision end to end: boundary, control and entity lifelines, guards, returns |
| Object, approved claim snapshot | [object-diagram.mmd](object-diagram.mmd) | [SVG](object-diagram.svg) | [PNG](object-diagram.png) | Instance snapshot of the Class diagram for one synthetic claim |
| Deployment | [deployment-diagram.mmd](deployment-diagram.mmd) | [SVG](deployment-diagram.svg) | [PNG](deployment-diagram.png) | Docker Compose nodes, containers, deployed artifacts, communication paths |

The **Admin role is revoked from every diagram** by the task revision in
[../diagram-agent-task.md](../diagram-agent-task.md). Admin-only behavior in the application is not
modeled here; no Admin actor, admin-only use case, admin lifeline, admin class, or admin deployment
responsibility appears.

## Source format

The `.mmd` files use Mermaid syntax rendered with [Pele](https://github.com/obsidianmd/pele) 1.13.0,
pinned in [package.json](package.json) as a `devDependency`. Pele renders offline, so no browser or
Mermaid service is needed for the SVGs.

Diagram types used:

- `usecase-beta` for the sea-level and fish-level use case diagrams;
- `swimlane-beta` for the activity diagram (top-level subgraphs become lanes, flowchart syntax inside);
- `classDiagram` for the class diagram and for the object diagram;
- `sequenceDiagram` for the sequence diagram;
- `flowchart` for the deployment diagram.

Mermaid has no native object or deployment diagram type, so those two use the closest notation that
can still carry the required UML elements. The exact substitutions are listed in
[diagram-notes.md](diagram-notes.md#notation-substitutions).

Key syntax used:

```text
# Class diagram: plain line, aggregation and composition with multiplicities.
User "1" -- "0..*" Claim : submits
Claim "0..*" -- "1" ClaimStatus : has
Document "0..*" --* "1" Claim : belongs to     # part --* whole; whole keeps the right-side 1
```

```text
# Sequence diagram: actors, «stereotype» participants, activation, alt frames and guard notes.
actor Analyst
participant UI as «boundary»<br/>ClaimDetail
analyst->>UI: Confirm & save decision
activate API
alt analyst is not the assignee
  ...
else assigned analyst
  ...
end
deactivate API
Note over API: write guard rules as notes<br/>rather than nested frames
```

```text
# Object diagram: classDiagram boxes whose names are wrapped in <u> so they render underlined,
# holding only attribute values; plain lines are the links.
class claim_0142["<u>claim_0142 : Claim</u>"] {
  claim_id = "CLM-2026-0142"
  status = "Approved"
}
claim_0142 -- client_2041
```

```text
# Deployment diagram: subgraph = node / execution environment, inner boxes = artifacts,
# edge labels = verified protocols and paths.
subgraph host["«device» Docker host — Ubuntu 24.04 VM (Terraform) or operator machine"]
  subgraph fe["«execution environment» frontend container — nginx:stable-alpine, port 80"]
    spa["«artifact» SPA build<br/>index.html + /assets"]
  end
end
fe -- "HTTP /api/ and /storage/ (proxy_pass backend:80)" --> be
```

`--` and `---` are markerless, so actor-to-use-case associations render as plain lines without
navigation arrowheads; that layout device is explained in the notes. In the activity source, `( )`
is a rounded action, `[ ]` an object node, `{ }` a decision or merge diamond, `(( ))` the initial
node and `((( )))` the final-activity node.

## Regenerate the renders

Requires Node.js 20 or newer.

```powershell
cd docs/diagrams
npm install
npm run render
```

This rewrites every `.svg` from its `.mmd` source. To refresh the PNG previews as well, run:

```powershell
npm run render -- --png
```

PNG export uses headless Chrome or Chromium. If it is not on a standard path, set `CHROME` to the
executable. The checked-in PNGs are 2x previews; the SVGs are the canonical renders.

Edit the `.mmd` sources, then rerun the render command. To refresh only one diagram, pass its source
name, for example `npm run render -- sequence-diagram.mmd --png`. Do not edit the `.svg` or `.png`
files by hand. Keep actor names (`Client`, `Analyst`) and base use case names identical across the
use case sources, keep object names and classes in the object diagram aligned with the class
diagram, and do not add `Admin`; that role is revoked from the diagram scope.

## Known limitations

- `0684-P09.pdf` (Object diagram) and `0684-P10.pdf` (Deployment diagram) are not present in this
  repository. Those two diagrams follow the element rules summarized in
  [../diagram-agent-task.md](../diagram-agent-task.md) and were not checked against the PDF visuals.
  See the notes for the exact consequence.
- `0684-P07.pdf` exists under `slide/` but is not one of the six PDFs this task requires.
