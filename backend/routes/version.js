import express from "express";
import fs from "fs";
import internalRemoteVersion from "../internal/remote-version.js";
import { debug, express as logger } from "../logger.js";

const router = express.Router({
	caseSensitive: true,
	strict: true,
	mergeParams: true,
});

/**
 * /api/version/check
 */
router
	.route("/check")
	.options((_, res) => {
		res.sendStatus(204);
	})

	/**
	 * GET /api/version/check
	 *
	 * Check for available updates
	 */
	.get(async (req, res, _next) => {
		try {
			const data = await internalRemoteVersion.get();
			const update_requested = fs.existsSync('/data/.update-requested');
			res.status(200).send({
				...data,
				update_requested
			});
		} catch (error) {
			debug(logger, `${req.method.toUpperCase()} ${req.path}: ${error}`);
			// Send 200 even though there's an error to avoid triggering update checks repeatedly
			res.status(200).send({
				current: null,
				latest: null,
				update_available: false,
				update_requested: fs.existsSync('/data/.update-requested')
			});
		}
	});

/**
 * POST /api/version/update
 *
 * Trigger an update request flag
 */
router
	.route("/update")
	.options((_, res) => {
		res.sendStatus(204);
	})
	.post(async (req, res, next) => {
		try {
			fs.writeFileSync('/data/.update-requested', new Date().toISOString());
			res.status(200).send({ success: true, message: "Update signal emitted" });
		} catch (error) {
			debug(logger, `${req.method.toUpperCase()} ${req.path}: ${error}`);
			next(error);
		}
	});

export default router;
