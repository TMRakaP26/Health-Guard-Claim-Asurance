# Diagram Generation Task: Health Guard Claim Assurance

## Objective
Create **six UML diagrams** for the repository `TMRakaP26/Health-Guard-Claim-Asurance` using the actual codebase, current business logic, database schema, roles, routes, deployment configuration, and existing documentation as the source of truth. Follow the six attached course PDFs **strictly**. This is a documentation/modeling task, not an implementation or redesign task.

## Scope revision: Admin role revoked from every diagram (2026-12-02)
The project owner has revoked the **Admin** role from every diagram in this task. Model only `Client`
and `Analyst`. In particular:

- Do not draw an `Admin` actor in any use case diagram.
- Do not draw admin-only use cases, admin swimlanes, admin sequence participants/messages, admin
  classes/objects, or admin deployment responsibilities.
- Do not imply that Admin participates in any modeled flow.
- Admin-only behavior remains implemented in the repository and may still be cited in
  `diagram-notes.md` to explain an exclusion, but it must not appear in a diagram.
- This revision overrides any earlier wording in this document that implies Admin is an actor or a
  diagram participant.

## Mandatory source files to study
Read these files fully, including illustrations and examples, before modeling:

- `0684-P02.pdf`: Use Case Diagram, including the three use-case levels.
- `0684-P04.pdf`: Activity Diagram.
- `0684-P05.pdf`: Class Diagram.
- `0684-P06.pdf`: Sequence Diagram.
- `0684-P09.pdf`: Object Diagram.
- `0684-P10.pdf`: Deployment Diagram.

The PDF rules below are summarized to guide the work. When any rule below is incomplete or ambiguous, consult the corresponding PDF page/visual directly and defer to the PDF, not generic UML convention. Do not silently import conventions that conflict with the course material.


## Before drawing anything: repository discovery and evidence
1. Inspect the repository, current branch, README, architecture documentation, backend/frontend structure, database models and migrations, API routes, auth/role logic, business workflows, Docker/compose and deployment/CI configuration, environment examples (do not expose secrets), tests, and existing diagrams.
2. Confirm what is implemented versus merely planned, documented, mocked, or unused. Do not diagram intended features as implemented.
3. Use exact terminology and names that exist in the project where possible. Do not invent actors, entities, operations, fields, interactions, services, nodes, network links, or system behavior.
4. Resolve contradictions by evidence priority: running/implemented code and schema; current deployment/configuration; tests; current documentation. Note any unresolved discrepancy in a separate `diagram-notes.md` instead of guessing.
5. Keep each diagram internally consistent with the others. Use cases, activities, sequence messages, classes, object instances, and deployment artifacts must refer to the same real system.
6. Make diagrams readable, correctly laid out, and not overcrowded. Prefer appropriate diagram source formats (for example Mermaid, PlantUML, or a native editable diagram format) only if the format can faithfully express the required UML notation. If Mermaid cannot represent a notation correctly, use PlantUML or another suitable source format. Do not use ASCII-art diagrams.
7. If a diagram is generated as a source file, include a render/export to a viewable format when the repository/tooling supports it. Keep editable source alongside the rendered image.
8. Never modify application behavior, infrastructure, secrets, environment files, database data, or deployment settings for this task.

## Deliverables and file organization
Create a dedicated documentation folder, preferably `docs/diagrams/`, containing:

- `use-case-sea-level` (diagram source and render)
- `use-case-fish-level` (diagram source and render)
- `activity-diagram` (diagram source and render)
- `class-diagram` (diagram source and render)
- `sequence-diagram` (diagram source and render)
- `object-diagram` (diagram source and render)
- `deployment-diagram` (diagram source and render)
- `diagram-notes.md`: assumptions avoided, implementation evidence/paths, limitations, and any code/document inconsistencies. The notes should not substitute for the diagrams.
- A brief `README.md` explaining which diagram is which, how to open/edit source, and how to regenerate renders.

The six *diagram types* requested are Use Case, Activity, Class, Sequence, Object, and Deployment. For Use Case, create two separate diagrams, Sea-level and Fish-level. This means seven diagram files/outputs total if counting the two Use Case levels separately, but still six diagram types. Do not create Kite-level.


# 1. Use Case Diagram (PDF P02)
Create **two** diagrams, only the two requested initial levels: **Sea-level** and **Fish-level**. Do not create Kite-level.

### Shared notation and rules
- The only permitted actors are `Client` and `Analyst`. The `Admin` role is revoked for all diagrams
  (see the scope revision above).
- Use case captures functional requirements and interaction between actor(s) and the system, and should communicate a usage narrative.
- **Actor**: a role, not a specific person/account. Actors are external to the system and represent a person or another system that interacts with it, sending/receiving information.
- **Use case**: the system's main functionality. Place inside the system boundary. Name using a **verb–noun phrase** (action-oriented phrase).
- **System boundary**: rectangle representing scope. Put system name inside/on top of boundary. Actors remain outside.
- **Association**: connects actor to use case. Usually a plain line; indicates communication. Only use direction arrows if modeling one-way communication. Multiplicity `*` may be used if relevant, but normally association is just a line.
- **`<<include>>`**: required/reused behavior included by another use case. Arrow direction is **from the base/including use case toward the included use case**.
- **`<<extend>>`**: optional/conditional behavior that extends a base use case. Arrow direction is **from the extending/optional use case toward the base use case**.
- **Generalization**: specialized use case points to the more general use case (hollow triangle toward general). Use only when specialization is evidenced and meaningful.
- Do not create `include`, `extend`, or generalization just to decorate the diagram. Relationship must be justified by behavior.

### Sea-level diagram
- Sea-level use cases usually represent **discrete interactions between a primary actor and the system**.
- Focus on actor-visible goals and complete system interactions, not internal helper steps.
- Include only `Client` and `Analyst` goals. Exclude admin-only goals such as user management,
  catalog management, payment recording, and deletion-request review because the Admin role is
  revoked from the diagram scope.
- Include actual actors and implemented system goals; omit internal services, database functions, individual API endpoints, and technical steps as use cases unless these are genuinely actor-facing goals.
- Keep the scope and naming clear and not overly granular.

### Fish-level diagram
- Fish-level use cases exist because they are **included by sea-level use cases** (`<<include>>` relationship per the PDF's level description).
- Show the lower-level, reusable/required system behaviors that are included from Sea-level use cases.
- Ensure the use cases represented at Fish-level have a clear corresponding `<<include>>` relation from the Sea-level diagram. Avoid disconnected arbitrary fish-level behaviors.
- If the repo does not evidence a meaningful include decomposition, do not force one. Record the limitation and create only defensible decomposition, or report that Fish-level cannot be truthfully populated.
- Fish and Sea levels are system use cases, unlike Kite-level which is broader business interaction. **Do not create Kite-level.**
- Create separate Sea-level and Fish-level diagrams, but maintain matching use-case names and relationship logic across both. A cross-reference/legend may help, without adding non-UML elements inside the diagram.

### Use case verification
- All actors are external roles.
- All use cases are within the boundary and named verb–noun/action phrases.
- Sea-level goals are discrete actor/system interactions.
- Fish-level use cases are valid required included behavior, not invented implementation details.
- Include arrow directions are base -> included; extend directions are optional extension -> base; generalization points specialized -> general.
- Confirm associations and include links are supported by repository evidence.


# 2. Activity Diagram (PDF P04)
Model a real workflow/use case from this application. Choose a sufficiently important end-to-end flow based on implemented functionality, and title it explicitly. One activity diagram may be created for the selected workflow; the PDF says each use case can have one activity diagram, so do not combine unrelated use cases into one activity.

### Elements and rules
- **Action**: simple, indivisible behavior; use a rounded action shape labeled with its action name.
- **Activity**: represents a set/group of actions; label it with its name if using the activity container concept.
- **Object Node**: represents an object passed along object flows; label it with its class name.
- **Control Flow**: arrow indicating execution order.
- **Object Flow**: arrow showing an object moving from one action/activity to another. Use only when an actual data/object output is passed.
- **Initial Node**: starting point of a series of actions/activities.
- **Final-Activity Node**: stops all control and object flows in the activity.
- **Final-Flow Node**: stops only a specific control or object flow, not necessarily the whole activity.
- **Decision Node**: condition/test node where only one outgoing path is taken. Label outgoing edges with guards/criteria, such as `[valid]` and `[invalid]`, and ensure conditions are mutually understandable and cover the actual outcomes.
- **Merge Node**: rejoins alternate paths that originated from a decision. Do not confuse it with a join.
- **Fork Node**: splits behavior into concurrent/parallel activity flows. Use only if the system actually executes parallel behavior.
- **Join Node**: synchronizes/rejoins parallel flows. Do not use it to merge ordinary alternatives.
- **Swimlane**: divide diagram into rows/columns to assign actions to the responsible actor/object. Label lanes with actual roles or objects. Actions must be placed in the lane of the entity responsible for them.
### Activity quality constraints
- Start and end nodes are clear.
- Workflow matches code/tested behavior, including validations, failures, retry/exception or review paths if they are implemented and relevant.
- Every decision branch has a guard; alternatives rejoin with a Merge where appropriate.
- Parallelism must be genuine, not merely simultaneous-looking.
- Use object nodes/flows only where data is passed between actions, labeled with real class/data names.
- Avoid excessive action granularity or technical internals that obscure the user/system process.


# 3. Class Diagram (PDF P05)
Create a static class model that accurately represents implemented domain structure and relationships. Do not make it an ERD or a database-only diagram.
### Class notation and rules
- **Class**: represents people, places, or things the system needs to capture/store information about. Draw class as a compartmented box:
  1. class name at the top, bold and centered;
  2. attributes in the middle;
  3. operations in the bottom.
- Do not explicitly list operations that are common/available to every class unless they are meaningful class-specific behavior. Use actual operations where supported by code, and do not fabricate methods to fill the compartment.
- **Attribute**: property representing object state. Derived attributes are marked with `/` before the attribute name.
- **Operation**: behavior/function class can perform. Include parentheses, and parameters only when supported/meaningful. Operations may be constructors, query/request, or update operations.
- **Generalization**: inheritance / is-a relation among classes, hollow triangle pointing to the parent/general class. Only model actual inheritance.
- **Association**: relationship between classes or a class with itself. Label with a verb phrase or role name that accurately represents the relationship. Multiplicities must be included where supported/meaningful.
- **Multiplicity format**: `minimum..maximum`, examples `1`, `0..1`, `0..*`, `1..*`, bounded values (such as `2..4`), or multiple values (such as `1..3,5`) when justified. Read multiplicity in both directions and ensure it means what the model intends. Avoid defaulting all links to `1..*`.
- **Aggregation**: hollow diamond at the whole/aggregate side. Represents a whole-part relationship where parts can be independent/not tightly lifecycle-bound. Use only when the repository/domain supports that semantics.
- **Composition**: filled diamond at the composite/owner side. Parts are not shareable/interchangeable and exist for the composite's lifecycle. Follow the PDF's composition rule: the right-side multiplicity of the composition example is constrained to `1`; verify the PDF visual/examples and model the direction accordingly. Do not use composition as a synonym for foreign-key association.
- Relationships should be selected based on evidence and UML meaning. If uncertain between association, aggregation, or composition, use a plain association and document uncertainty rather than inventing ownership semantics.
### Class diagram quality constraints
- Inspect ORM/schema/models, domain types, services/controllers and relevant code to identify actual classes and their responsibilities.
- Use actual class names, attributes, types if clear, and real method names where appropriate.
- Include key relationships and multiplicity, not every framework class, UI component, or utility class.
- Ensure the model is consistent with implemented database schema and avoid duplicate concepts.


# 4. Sequence Diagram (PDF P06)
Model one specific use case from the Use Case diagrams and show its time-ordered object interactions. Prefer an important implemented flow with enough interactions to illustrate the system. Title/name the use case and keep it consistent with the use-case model.
### Elements and rules
- **Actor**: external person/system benefiting from the system, outside it; participates by sending/receiving messages; place at the top.
- **Object**: participating object that sends and/or receives messages; place participants at the top. Where appropriate, use the course's alternate object/class representation:
  - Boundary class: program/UI view
  - Control class: controller/coordination
  - Entity class: domain/data class
  Use these roles only if they match the actual architecture. Do not force MVC on a non-MVC repository.
- **Lifeline**: vertical line representing object's existence during interaction. Put an `X` at the end when an object stops participating/dies.
- **Execution Occurrence**: narrow vertical rectangle on a lifeline showing when an object is executing/sending or receiving a message.
- **Message**: conveys information from one object to another. Operation call messages use labeled **solid arrows**. Return messages are labeled with returned value/result and use **dashed arrows**.
- **Guard Condition**: condition that must be met for the message/flow to happen. Use guards for conditional interactions and make conditions match actual validation/business logic.
- **Object Destruction**: `X` at lifeline end only when the object is destroyed/ceases to exist in that interaction. Do not add X to ordinary request completion.
- **Frame**: frame border and label/context identify the sequence diagram/use case.
### Sequence quality constraints
- Time progresses from top to bottom.
- Use actual objects/components and operation/message names where evidence exists.
- Include validation, persistence, returns, error handling and alternate branches only as they are actually implemented and relevant.
- Calls and returns must be directionally correct. Do not depict a return as a solid call arrow.
- The actor interacts with boundary/UI/API as actually appropriate, not directly with database objects unless the code genuinely does that.
- Avoid showing the entire architecture as a sequence. This is a single use-case scenario, not a deployment or flowchart.
- Do not create fake lifelines or messages solely to make the diagram look complex.


# 5. Object Diagram (PDF P09)
Create an instance snapshot of a meaningful implemented data scenario at a specific point in time. This must be a snapshot, not another class diagram.
### Notation and rules
- Object diagram is an instantiation of all or part of the Class Diagram and a snapshot of objects at one time.
- It shows object instances, links/relationships, and concrete attribute values.
- It models a static design/process view through a real example/prototype.
- Usually consists of **objects and connectors/links**.
- Object name/notation must be **underlined**.
- When class is named, use `instanceName : ClassName` (the colon is mandatory). If only class name is shown, still include the colon as the PDF states.
- General form: `instance name : class name`.
- Populate with plausible, non-sensitive synthetic example values only. Never use real patient/claim/person identifiers or secrets from repo fixtures. Clearly state that values are illustrative if fabricated.
### Object diagram quality constraints
- Every instance must correspond to a class in the class diagram.
- Every connector must correspond to a valid class association/link.
- Attribute values must be concrete and type-consistent, and the snapshot must make sense at a clearly stated moment/state.
- Do not list methods/operations in object instances.
- Underline object names in the rendered diagram; if the chosen renderer cannot underline, use a format that can or explicitly document that limitation and preserve UML-correct rendered output by another means.


# 6. Deployment Diagram (PDF P10)
Show the actual physical/runtime deployment of this repository. Do not confuse deployment with application component architecture or a generic cloud architecture.
### Elements and rules
- **Deployment diagram purpose**: represent relationships among hardware/physical infrastructure components and show configuration of process nodes and artifacts running in the system; can show communications between nodes.
- **Node**: computational resource such as client computer, server, separate network, or individual network device. Label by name. Node may have stereotype identifying kind (device, client workstation, application server, mobile device, etc.). Use node notation from the PDF.
- Include additional node forms from the PDF where appropriate (the PDF lists examples such as workstation, server, mainframe, subnetwork, database, and firewall). Only include nodes that actually exist or are reasonably grounded in the current deployment.
- **Artifact**: software or database specification, such as tables/database, database view, software component/layer, source file, executable. Label by name; stereotype may identify artifact type such as source, database table, executable. Artifacts should be deployed inside/onto the node that actually hosts them.
- **Node with artifact**: explicitly show artifacts deployed on physical/runtime nodes.
- **Communication Path**: association between two nodes enabling message exchange. Can carry a stereotype to label the communication type (examples in PDF: LAN, Internet, serial, parallel). Label links only with protocols/paths that are verified from code/config/deployment.
### Deployment version guidance from P10
The PDF presents six variants:
1. Version 1, basic deployment view.
2. Version 2, with the system name identified (example slide notes system name).
3. Version 3, alternate deployment representation.
4. Version 4, top-level network model.
5. Version 5, simplified low-level network model.
6. Version 6, detailed low-level network model.
For this task, **create one deployment diagram**, not six variants, unless the owner explicitly requests all six. Use the most suitable detail level for this repository and make it clear enough to communicate real hosting, runtime nodes, deployed artifacts, and connections. Do not invent physical devices, network topology, cloud products, or security appliances. If the deployment uses Azure VM/containers, depict the configuration verified in repo/deployment documentation, not an assumed Azure architecture.
### Deployment quality constraints
- Show the client-side node(s) and server/runtime nodes as grounded in actual deployment.
- Show real artifacts/software/database components hosted on their respective nodes.
- Show communication paths between nodes and use grounded protocol labels where known.
- Distinguish node from artifact visually and semantically.
- Do not expose secret values, credentials, public IPs, tokens, or sensitive config.
- If repository configs cannot establish the actual deployment (for example, external managed resources), mark them as **documented assumption/unknown** in notes and do not draw as confirmed facts.


# Cross-diagram consistency and review
Before finalizing, conduct a consistency audit:
- Actor names/roles agree between both Use Case diagrams and Activity/Sequence diagrams, and only
  `Client` and `Analyst` appear (Admin is revoked).
- Sea-level use cases are actor goals; Fish-level behaviors are actually included by Sea-level use cases.
- Activity flow is a real process for one use case, with correct node types, guards, merges, forks/joins, object flow, and swimlanes where used.
- Sequence participants and message names match the actual code and use case. Calls, returns, guards, lifelines, execution rectangles, frame and destruction notation are correct.
- Class names, attributes, operations and relationships match implementation/schema. Multiplicity is logically correct in both directions.
- Object snapshot uses the Class Diagram's classes/relationships, valid object naming, underlined instance names, and synthetic concrete values.
- Deployment shows verified runtime nodes, artifacts and communication paths. It does not falsely imply resources or topology that are not present.
- Diagram source files render without syntax errors. Images are readable, not clipped, and labels/arrowheads are visible.
- Diagram files contain no unsupported/invented behaviors. Any uncertainty goes in `diagram-notes.md`.

## QA gate (must be performed before declaring complete)
Use a separate verification pass, ideally by a fresh agent or independent reviewer, with this checklist:
1. Compare each diagram element against source code/config/docs and record evidence paths.
2. Compare notation and relationship directions against the corresponding PDF. Review PDF visuals for arrowheads, node shapes, diamonds, underlining, boundary, multiplicities, swimlanes, flow final nodes, message return style, etc.
3. Identify omissions, unsupported assumptions, wrong relationship directions, false parallelism, incorrect multiplicity, or inconsistencies across diagrams.
4. Fix the issues, regenerate outputs, and rerun render/syntax checks.
5. Do not declare completion if any required notation or source-grounding issue remains unresolved. Report the limitation instead.

## Final report
At completion, report:
- list of created diagrams and exact file paths;
- source format(s) and how to render them;
- selected use case/workflow for Activity and Sequence and why;
- evidence paths used (code/docs/config/test locations, not secret values);
- verification performed and results;
- unresolved ambiguities/limitations.

Do not provide only a high-level summary. Deliver the actual diagram files and renders in the repository.
