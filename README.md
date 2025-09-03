# Multi-Source AI Agent

This project implements an intelligent agent that answers questions using multiple data sources:

- **SQLite databases**: Queries structured data
- **Document text files**: Extracts information from text documents
- **External data**: Accesses data via bash commands (with user approval)

## Features

- Intelligent routing to appropriate data sources based on the question
- Conversational command-line interface
- Secure bash command execution with user approval
- Integration of information from multiple sources

## Setup Instructions

### Prerequisites

- Node.js (v16 or higher)
- Google Gemini API key (free tier available at https://aistudio.google.com/)

### Installation

1. Clone this repository
   ```bash
   git clone <your-fork-url>
   cd hiring-challenge-alpha