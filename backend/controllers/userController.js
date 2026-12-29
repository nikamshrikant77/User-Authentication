export function getCurrentUser(req, res) {
  return res.json({
    user: {
      sub: req.auth.sub,
      username: typeof req.auth.username === 'string' ? req.auth.username : null,
    },
  })
}
