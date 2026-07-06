import {
  createProblemForUser,
  deleteProblemForUser,
  findProblemByIdForUser,
  getSmartSessionProblemsForUser,
  isValidProblemId,
  listProblemsForUser,
  PROBLEM_NOT_FOUND_MESSAGE,
  reviseProblemForUser,
  updateProblemForUser,
  VALIDATION_FAILED_MESSAGE,
} from "../services/problemService.js";

function getUserId(req) {
  return req.user?._id || req.user?.id || null;
}

function notFound(res) {
  return res.status(404).json({ message: PROBLEM_NOT_FOUND_MESSAGE });
}

function validationFailed(res, errors) {
  return res.status(422).json({ message: VALIDATION_FAILED_MESSAGE, errors });
}

function hasValidProblemId(req, res) {
  if (isValidProblemId(req.params.id)) return true;
  notFound(res);
  return false;
}

export async function createProblem(req, res) {
  const result = await createProblemForUser(req.body, getUserId(req));
  if (result.errors) return validationFailed(res, result.errors);

  return res.status(201).json({ problem: result.problem });
}

export async function getProblems(req, res) {
  const result = await listProblemsForUser(req.query, getUserId(req));
  return res.json(result);
}

export async function getProblemById(req, res) {
  if (!hasValidProblemId(req, res)) return;

  const problem = await findProblemByIdForUser(req.params.id, getUserId(req));
  if (!problem) return notFound(res);

  return res.json({ problem });
}

export async function updateProblem(req, res) {
  if (!hasValidProblemId(req, res)) return;

  const result = await updateProblemForUser(req.params.id, req.body, getUserId(req));
  if (result.errors) return validationFailed(res, result.errors);
  if (!result.problem) return notFound(res);

  return res.json({ problem: result.problem });
}

export async function deleteProblem(req, res) {
  if (!hasValidProblemId(req, res)) return;

  const problem = await deleteProblemForUser(req.params.id, getUserId(req));
  if (!problem) return notFound(res);

  return res.status(204).send();
}

export async function reviseProblem(req, res) {
  if (!hasValidProblemId(req, res)) return;

  const problem = await reviseProblemForUser(req.params.id, req.body, getUserId(req));
  if (!problem) return notFound(res);

  return res.json({ problem });
}

export async function getSmartSession(req, res) {
  const problems = await getSmartSessionProblemsForUser(getUserId(req));
  return res.json({ problems });
}
