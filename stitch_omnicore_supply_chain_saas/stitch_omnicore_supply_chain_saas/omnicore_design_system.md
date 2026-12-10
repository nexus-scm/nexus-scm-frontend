---
name: "Nexus SCM Cloud — Material Design 3 Enterprise"
description: "An AI-native, multi-tenant Material Design 3 enterprise supply chain execution design system inspired by Google Cloud Console, Salesforce Lightning, Linear, and Manhattan Active."
---

## Overview

Nexus SCM Cloud is an AI-native supply chain execution platform built on Material Design 3 (M3) Enterprise principles. It delivers maximum visibility with minimum cognitive load for operators processing millions of orders and SKUs daily across global warehouses. Inspired by Google Cloud Console, Salesforce Lightning, Linear, and Manhattan Active, the interface pairs crisp `#F8FAFC` light surfaces and `#202124` dark surfaces with `#1A73E8` primary action focus, dense tabular grids, collapsible navigation, and a contextual right-hand inspector.

## Colors

- **Primary (`#1A73E8`) & Secondary (`#4285F4`):** Google Cloud blue anchors primary CTAs, active navigation states, and focus rings. For WCAG AA body text contrast on `#1A73E8` or `#FFFFFF`, paired `on-primary` and `primary-text` roles are calibrated to meet >= 4.5:1.
- **Status Tokens:** `#34A853` (Success), `#FBBC04` (Warning), `#EA4335` (Error) communicate SLA health, inventory alerts, and exceptions.
- **Light & Dark Themes:** Light mode uses `#F8FAFC` background and `#FFFFFF` cards; Dark mode uses `#202124` background and `#292A2D` elevated containers.

```yaml
colors:
  brand-primary: "#1A73E8"
  brand-secondary: "#4285F4"
  success: "#34A853"
  on-success: "#2D2D2D"
  success-container: "#E6F4EA"
  on-success-container: "#137333"
  warning: "#FBBC04"
  on-warning: "#202124"
  warning-container: "#FEF7E0"
  on-warning-container: "#AB5E00"
  error: "#EA4335"
  on-error: "#FFFFFF"
  error-container: "#FCE8E6"
  on-error-container: "#C5221F"
  info: "#1A73E8"
  on-info: "#FFFFFF"
  info-container: "#E8F0FE"
  on-info-container: "#1967D2"
  tenant-blue: "#1A73E8"
  on-tenant-blue: "#FFFFFF"
  tenant-blue-surface: "#E8F0FE"
  tenant-green: "#1E8E3E"
  on-tenant-green: "#101010"
  tenant-green-surface: "#E6F4EA"
  tenant-purple: "#7B1FA2"
  on-tenant-purple: "#FFFFFF"
  tenant-purple-surface: "#F3E8FD"
  light:
    primary: "#1967D2"
    on-primary: "#FFFFFF"
    primary-container: "#E8F0FE"
    on-primary-container: "#174EA6"
    secondary: "#4285F4"
    on-secondary: "#212121"
    secondary-container: "#D2E3FC"
    on-secondary-container: "#174EA6"
    tertiary: "#202124"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#E8EAED"
    on-tertiary-container: "#202124"
    error: "#D93025"
    on-error: "#FFFFFF"
    error-container: "#FCE8E6"
    on-error-container: "#A50E0E"
    background: "#F8FAFC"
    on-background: "#202124"
    surface: "#F8FAFC"
    surface-dim: "#E2E8F0"
    surface-bright: "#FFFFFF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F1F5F9"
    surface-container: "#E8EDF3"
    surface-container-high: "#E2E8F0"
    surface-container-highest: "#CBD5E1"
    on-surface: "#202124"
    surface-variant: "#E8EAED"
    on-surface-variant: "#5F6368"
    outline: "#70757A"
    outline-variant: "#DADCE0"
    inverse-surface: "#202124"
    inverse-on-surface: "#F8FAFC"
    inverse-primary: "#8AB4F8"
  dark:
    primary: "#8AB4F8"
    on-primary: "#062E6F"
    primary-container: "#174EA6"
    on-primary-container: "#D2E3FC"
    secondary: "#669DF6"
    on-secondary: "#062E6F"
    secondary-container: "#1E3A5F"
    on-secondary-container: "#D2E3FC"
    tertiary: "#BDC1C6"
    on-tertiary: "#202124"
    tertiary-container: "#3C4043"
    on-tertiary-container: "#E8EAED"
    error: "#F28B82"
    on-error: "#601410"
    error-container: "#8C1D18"
    on-error-container: "#F9DEDC"
    background: "#202124"
    on-background: "#E8EAED"
    surface: "#202124"
    surface-dim: "#171717"
    surface-bright: "#3C4043"
    surface-container-lowest: "#171717"
    surface-container-low: "#242528"
    surface-container: "#292A2D"
    surface-container-high: "#35363A"
    surface-container-highest: "#3C4043"
    on-surface: "#E8EAED"
    surface-variant: "#3C4043"
    on-surface-variant: "#A5ABB0"
    outline: "#9AA0A6"
    outline-variant: "#3C4043"
    inverse-surface: "#E8EAED"
    inverse-on-surface: "#202124"
    inverse-primary: "#1A73E8"
```

## Typography

**Plus Jakarta Sans** (Google Fonts geometric substitute for proprietary Google Sans) is used for display titles, KPI figures, and section headings; **Inter** is used for dense data tables, forms, and navigation; **JetBrains Mono** is used for SKUs, order IDs, AWBs, and API keys.

```yaml
typography:
  display-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.2px
  headline-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  headline-sm:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-md:
    fontFamily: "JetBrains Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "JetBrains Mono"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

A strict **4px** base spacing system (`4px`, `8px`, `12px`, `16px`, `24px`, `32px`) governs all desktop, laptop, tablet, and mobile breakpoints (`1920px`, `1440px`, `1024px`, `768px`). Desktop layouts pair a collapsible 240px left navigation rail, a sticky 56px top utility bar (Universal Search, AI Copilot, Notifications, Approvals, Tasks, Theme Toggle, User Profile), a fluid main workspace, and an optional 320px right context inspector.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 24px
```

## Elevation & Depth

Material Design 3 tonal surface stepping (`surface` → `surface-container-lowest` → `surface-container-low`) combined with 1px hairline borders (`outline-variant`). Floating command palettes, drawers, and modals use subtle M3 elevation shadows.

## Shapes

M3 Enterprise corner radii: `4px` (`sm`) for compact badges and table controls, `8px` (`DEFAULT`/`md`) for cards, buttons, and inputs, `12px` (`lg`) for drawers and panels, and `9999px` (`full`) for status pills and avatars.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 8px
  lg: 12px
  xl: 16px
  full: 9999px
```

## Motion & Micro-interaction

Purposeful, zero-decoration feedback: `100ms` for hover/selection state changes, `200ms` decelerated enter for drawers and command palettes, `150ms` exit.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

Concise, operational, and data-first. Action buttons use clear verb-noun labels (`Release Wave`, `Create Workflow`, `Run AI Forecast`, `Export CSV`). All metrics and table numbers use `tabular-nums`.

## Components

- `components/button.html` — `button-primary`, `button-secondary`, `button-icon`, `button-with-icon`, `button-destructive`
- `components/card.html` — `card-elevated`, `card-action`, `card-interactive`
- `components/input-field.html` — `input-field-text`, `input-field-icon`
- `components/table.html` — `table-standard`, `table-interactive`
- `components/badge.html` — `badge-success`, `badge-warning`, `badge-error`, `badge-numeric`
- `components/tabs.html` — `tabs-horizontal`
