@echo off
rem Opens the settings file in Notepad. Your key stays in this file on this computer.
cd /d "%~dp0"
if not exist .env copy .env.example .env >nul
start "" notepad .env
