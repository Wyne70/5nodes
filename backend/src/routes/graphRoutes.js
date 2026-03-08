const express = require('express');
const router = express.Router();
const graphController = require('../controllers/graphController');

// Routes
router.get('/graph', graphController.getAllNodes);
router.get('/search', graphController.searchNodes);
router.get('/nodes/:id', graphController.getNodeDetails);
router.get('/stats', graphController.getGraphStats);

// CRUD Operations
router.post('/nodes', graphController.createNode);
router.put('/nodes/:id', graphController.updateNode);
router.delete('/nodes/:id', graphController.deleteNode);
router.post('/relationships', graphController.createRelationship);
router.delete('/relationships/:id', graphController.deleteRelationship);

module.exports = router;
