---
'@labre/affine-gfx-wardley': minor
'@labre/affine-gfx-edgy': minor
'@labre/affine-gfx-bpmn': minor
'@labre/affine-gfx-cynefin-estuarine': minor
'@labre/affine-gfx-template': minor
---

A host with no editor can now read the frameworks' hand-composed templates (the worked scenes and example maps of the Templates panel) from each framework's editor-free entry: `wardleyComposedTemplateCategory` (Tea Shop, Kodak inertia) on `@formicoidea/labre-framework-wardley/interchange`, `edgyComposedTemplateCategory` (Facets overview, Customer journey, Service blueprint, Organisation chart) on `@formicoidea/labre-framework-edgy/interchange`, `bpmnComposedTemplateCategory` (Simple process, Message exchange) on `@formicoidea/labre-framework-bpmn/interchange`, and `cynefinComposedTemplateCategory` (Decision sorting) and `estuarineComposedTemplateCategory` (Constraint map) on `@formicoidea/labre-framework-cynefin/interchange`. Each holds the very templates the panel lists, under the panel tab's own `name` and `nameKey`, so `templateId` and `localizeTemplate` from `@formicoidea/labre-core/gfx/template/catalogue` work on them unchanged. The panel's other framework cards are not there on purpose: each stands for a toolbar command, which a host places through the framework's toolbox on the same entry. C4, UML and the three DDD boards have no composed template. `surfaceYMap` joins the catalogue entry. The panel and every template are unchanged.
