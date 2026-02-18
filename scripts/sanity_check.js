import axios from 'axios';
import * as cheerio from 'cheerio';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import fs from 'fs';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { Pinecone } from '@pinecone-database/pinecone';

dotenv.config();

console.log("✅ Basic Imports Working");

if (!process.env.MONGODB_URI) console.error("❌ MONGODB_URI missing");
if (!process.env.GEMINI_API_KEY) console.error("❌ GEMINI_API_KEY missing");
if (!process.env.PINECONE_API_KEY) console.error("❌ PINECONE_API_KEY missing");

console.log("✅ Environment Variables Checked");
process.exit(0);
