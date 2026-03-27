"use client";

import { Spinner } from "@/components/ui/spinner";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useState, useEffect, useMemo, ChangeEvent } from "react";
import { FaCheck, FaCopy, FaXmark } from "react-icons/fa6";
import { toast } from "sonner";

import dynamic from "next/dynamic";
import { useDebounce } from "use-debounce";

export default function Home() {
	const [file, setFile] = useState<File | null>(null);
	const [loading, setLoading] = useState<boolean>(false);

	const [raw, setRaw] = useState<string>(() => {
		if (typeof window !== "undefined") {
			return localStorage.getItem("savedJson") ?? "";
		}
		return "";
	});

	const [formatted, setFormatted] = useState<string>("");

	const [debouncedRaw] = useDebounce(raw, 300);

	function updateJsonInput(e: ChangeEvent<HTMLTextAreaElement>) {
		setRaw(e.target.value);
	}

	function updateFormattedJsonInput(e: ChangeEvent<HTMLTextAreaElement>) {
		setFormatted(e.target.value);
	}

	function copyFormattedJson() {
		if (typeof window !== "undefined" && formatted) {
			window.navigator.clipboard.writeText(formatted || error);
			toast("Copied to Clipboard");
		}
		return;
	}

	// save JSON safely
	useEffect(() => {
		if (typeof window !== "undefined" && debouncedRaw != null) {
			localStorage.setItem("savedJson", debouncedRaw);
		}
	}, [debouncedRaw]);

	const { error } = useMemo(() => {
		const text = debouncedRaw ?? "";

		if (!text.trim()) {
			return { error: "" };
		}

		try {
			const parsedJson = JSON.parse(text);
			const formattedJson = JSON.stringify(parsedJson, null, 4);
			setFormatted(formattedJson);
			return { error: "" };
		} catch (err) {
			const message = err instanceof Error ? err.message : "Invalid JSON input";
			setFormatted("");
			return { error: message };
		}
	}, [debouncedRaw]);

	async function handleSubmit(e: React.FormEvent) {
		setLoading(true);
		try {
			e.preventDefault();
			if (!file) return;

			const formData = new FormData();
			formData.append("jsonFile", file);

			const res = await fetch("https://api.cursedshrine.co.in/api/json-formatter/format-file", {
				method: "POST",
				body: formData,
			});

			if (res?.ok) {
				const blob = await res.blob();
				const contentDisposition = res.headers.get("Content-Disposition");
				console.log("content dis:", contentDisposition, "headers: ", res.headers);

				const filename = contentDisposition ? contentDisposition.split("filename=")[1].replace(/"/g, "") : "processed-file.json";

				// Create download link and trigger download
				const url = window.URL.createObjectURL(blob);
				const link = document.createElement("a");
				link.href = url;
				link.download = filename;
				document.body.appendChild(link);
				link.click();

				// Cleanup
				document.body.removeChild(link);
				window.URL.revokeObjectURL(url);
				setLoading(false);
			} else {
				toast("Something went wrong");
			}
		} catch (err) {
			console.log("Error: ", err);
		} finally {
			setLoading(false);
		}
	}

	// save JSON safely
	useEffect(() => {
		if (typeof window !== "undefined" && raw != null) {
			localStorage.setItem("savedJson", raw);
		}
	}, [raw]);

	useEffect(() => {
		setTimeout(() => {
			toast("Tip: Use File Upload for large json");
		}, 0);
	}, []);

	return (
		<div className="flex items-center justify-center p-4 overflow-clip font-semibold text-lg text-off-white">
			<main className="flex flex-wrap w-full overflow-clip p-4">
				<div className="w-full flex justify-center items-center gap-2 mb-4">
					{/* Hidden real input */}
					<input disabled={loading} id="json-file" type="file" accept=".json" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />

					<Tooltip>
						<TooltipTrigger asChild>
							{/* Fake input */}
							<label htmlFor="json-file" className="flex items-center gap-x-2 bg-off-white rounded-2xl py-1 px-4 text-black cursor-pointer min-w-max">
								{file ? file.name : "Upload File"}
								{loading && <Spinner />}
							</label>
						</TooltipTrigger>
						<TooltipContent className="bg-off-white rounded-2xl font-semibold">
							<p>Upload an ugly JSON file and get a clean formatted version (max 50MB)</p>
						</TooltipContent>
					</Tooltip>

					{file && (
						<div className="w-max flex gap-x-2">
							{/* Submit button */}
							<button className={`bg-off-white rounded-full p-2 text-black transition ${loading ? "opacity-50 cursor-not-allowed" : "hover:cursor-pointer"}`} onClick={handleSubmit} disabled={loading}>
								<FaCheck />
							</button>

							{/* Cancel button */}
							<button className={`bg-off-white rounded-full p-2 text-black transition ${loading ? "opacity-50 cursor-not-allowed" : "hover:cursor-pointer"}`} onClick={() => setFile(null)} disabled={loading}>
								<FaXmark />
							</button>
						</div>
					)}
				</div>

				<div className="flex w-full h-[calc(100svh-8rem)] gap-x-4 overflow-clip p-4">
					<div className="w-1/2 h-full">
						<textarea value={raw} onChange={updateJsonInput} spellCheck={false} className="h-full w-full bg-background-contrast rounded-3xl p-4 py-5 outline-none resize-none text-nowrap" />
					</div>
					<div className="w-1/2 h-full relative">
						<textarea value={error || formatted} onChange={updateFormattedJsonInput} spellCheck={false} className="h-full w-full bg-background-contrast rounded-3xl p-4 py-5 outline-none resize-none text-nowrap" />
						<button onClick={copyFormattedJson} className="text-white absolute top-4 right-4 hover:cursor-pointer">
							<FaCopy />
						</button>
					</div>
				</div>
			</main>
		</div>
	);
}
