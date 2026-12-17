# Kali AI Exploits

An AI-assisted security research toolkit for penetration testers working in Kali Linux environments. Surfaces relevant exploit paths, CVE context, and remediation notes from natural language descriptions of a target.

## Problem

Security researchers spend significant time translating target descriptions into concrete exploit paths. Looking up CVEs, checking tooling compatibility, and writing test scripts is repetitive work that slows down engagements.

## What I Built

A local agent that takes a target description, queries CVE databases and local tooling documentation, and returns a structured plan: relevant vulnerabilities, applicable Kali tools, suggested command sequences, and remediation notes.

**Scope:** Designed for authorised penetration testing engagements only. All testing against systems the operator has explicit written permission to test.

## Stack

- **Claude** — natural language to exploit path reasoning
- **Python** — CVE API integration and tool orchestration
- **Kali Linux toolset** — nmap, metasploit, sqlmap, etc.
- **Local LLM (optional)** — offline mode for air-gapped environments

## Outcome

Reduced time from target brief to actionable test plan. Used in [X engagements / for internal security audits].

---

**Author:** [Enrico Glingani](https://rico369.github.io) · [LinkedIn](https://www.linkedin.com/in/enricoglingani-ai-specialist)
