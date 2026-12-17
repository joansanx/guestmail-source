import "server-only";
import mongoose from "mongoose";
import { connectDb } from "@/lib/db";
import { catalogRows } from "@/lib/catalog";

async function collection() {
	await connectDb();
	return mongoose.connection.collection("platformPlanCatalog");
}

export async function readCatalog() {
	if (!process.env.MONGODB_URI) return {rows:catalogRows(), revision:0};
	const doc = await (await collection()).findOne({ _id: "sales" });
	return { revision: doc?.revision ?? 0, rows: catalogRows(doc?.entries) };
}

export async function writeCatalog(entries, revision, adminId) {
	try {
		const result = await (await collection()).updateOne({ _id: "sales", revision },
			{ $set: { entries, updatedAt: new Date(), updatedBy: adminId }, $inc: { revision: 1 } }, { upsert: revision === 0 });
		return Boolean(result.matchedCount || result.upsertedCount);
	} catch (error) {
		if (error.code === 11000) return false;
		throw error;
	}
}

export async function selectedPeriod(value) {
	if (!value || value === "quarter") return "quarter";
	return (await readCatalog()).revision ? value : "quarter";
}
