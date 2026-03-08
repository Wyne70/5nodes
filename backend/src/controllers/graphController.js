const database = require('../config/database');

class GraphController {
  async getAllNodes(req, res) {
    const session = database.getSession();

    try {
      const result = await session.run(
        `MATCH (n)
         OPTIONAL MATCH (n)-[r]->(m)
         RETURN n, collect(DISTINCT {relationship: type(r), target: m}) as relationships`
      );

      const nodes = [];
      const edges = [];
      const nodeMap = new Map();

      result.records.forEach(record => {
        const node = record.get('n');
        const nodeId = node.identity.toString();

        if (!nodeMap.has(nodeId)) {
          nodeMap.set(nodeId, {
            id: nodeId,
            labels: node.labels,
            properties: node.properties
          });
        }

        const relationships = record.get('relationships');
        relationships.forEach(rel => {
          if (rel.target) {
            const targetId = rel.target.identity.toString();
            edges.push({
              from: nodeId,
              to: targetId,
              label: rel.relationship
            });
          }
        });
      });

      nodes.push(...nodeMap.values());

      res.json({ nodes, edges });
    } catch (error) {
      console.error('Error fetching nodes:', error);
      res.status(500).json({ error: 'Failed to fetch graph data' });
    } finally {
      await session.close();
    }
  }

  async searchNodes(req, res) {
    const session = database.getSession();
    const { query } = req.query;

    if (!query) {
      return res.status(400).json({ error: 'Search query is required' });
    }

    try {
      const result = await session.run(
        `MATCH (n)
         WHERE ANY(key IN keys(n) WHERE toString(n[key]) CONTAINS $query)
         RETURN n
         LIMIT 50`,
        { query }
      );

      const nodes = result.records.map(record => {
        const node = record.get('n');
        return {
          id: node.identity.toString(),
          labels: node.labels,
          properties: node.properties
        };
      });

      res.json(nodes);
    } catch (error) {
      console.error('Error searching nodes:', error);
      res.status(500).json({ error: 'Failed to search nodes' });
    } finally {
      await session.close();
    }
  }

  async getNodeDetails(req, res) {
    const session = database.getSession();
    const { id } = req.params;

    try {
      const result = await session.run(
        `MATCH (n)
         WHERE ID(n) = $id
         OPTIONAL MATCH (n)-[r]-(connected)
         RETURN n, collect(DISTINCT {
           relationship: type(r),
           direction: CASE WHEN startNode(r) = n THEN 'out' ELSE 'in' END,
           node: connected,
           relationshipId: ID(r)
         }) as connections`,
        { id: parseInt(id) }
      );

      if (result.records.length === 0) {
        return res.status(404).json({ error: 'Node not found' });
      }

      const record = result.records[0];
      const node = record.get('n');
      const connections = record.get('connections').filter(c => c.node);

      res.json({
        id: node.identity.toString(),
        labels: node.labels,
        properties: node.properties,
        connections: connections.map(c => ({
          type: c.relationship,
          direction: c.direction,
          relationshipId: c.relationshipId,
          node: c.node ? {
            id: c.node.identity.toString(),
            labels: c.node.labels,
            properties: c.node.properties
          } : null
        })).filter(c => c.node)
      });
    } catch (error) {
      console.error('Error fetching node details:', error);
      res.status(500).json({ error: 'Failed to fetch node details' });
    } finally {
      await session.close();
    }
  }

  async getGraphStats(req, res) {
    const session = database.getSession();

    try {
      const result = await session.run(
        `MATCH (n)
         OPTIONAL MATCH (n)-[r]->()
         RETURN count(n) as totalNodes,
                count(r) as totalEdges`
      );

      const record = result.records[0];

      res.json({
        totalNodes: record.get('totalNodes').toNumber(),
        totalEdges: record.get('totalEdges').toNumber()
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
      res.status(500).json({ error: 'Failed to fetch stats' });
    } finally {
      await session.close();
    }
  }

  async createNode(req, res) {
    const session = database.getSession();
    const { labels, properties } = req.body;

    if (!labels || !Array.isArray(labels) || labels.length === 0) {
      return res.status(400).json({ error: 'At least one label is required' });
    }

    if (!properties || typeof properties !== 'object') {
      return res.status(400).json({ error: 'Properties object is required' });
    }

    try {
      const label = labels[0];
      
      // Filter out empty string values
      const validProperties = {};
      Object.entries(properties).forEach(([key, value]) => {
        if (value !== '' && value !== null && value !== undefined) {
          validProperties[key] = value;
        }
      });

      const propertyKeys = Object.keys(validProperties);
      
      // If no valid properties, just create node with label only
      let query, params;
      if (propertyKeys.length === 0) {
        query = `CREATE (n:${label}) RETURN n`;
        params = {};
      } else {
        const setClause = propertyKeys.map((key, index) => `n.${key} = $param${index}`).join(', ');
        query = `CREATE (n:${label}) SET ${setClause} RETURN n`;
        
        params = {};
        propertyKeys.forEach((key, index) => {
          params[`param${index}`] = validProperties[key];
        });
      }

      const result = await session.run(query, params);

      if (result.records.length === 0) {
        return res.status(500).json({ error: 'Failed to create node' });
      }

      const node = result.records[0].get('n');

      res.status(201).json({
        id: node.identity.toString(),
        labels: node.labels,
        properties: node.properties
      });
    } catch (error) {
      console.error('Error creating node:', error);
      res.status(500).json({ error: 'Failed to create node' });
    } finally {
      await session.close();
    }
  }

  async createRelationship(req, res) {
    const session = database.getSession();
    const { fromId, toId, type, properties } = req.body;

    if (!fromId || !toId || !type) {
      return res.status(400).json({ error: 'fromId, toId, and type are required' });
    }

    try {
      const fromIdInt = parseInt(fromId);
      const toIdInt = parseInt(toId);

      const checkResult = await session.run(
        `MATCH (a), (b) WHERE ID(a) = $fromId AND ID(b) = $toId RETURN a, b`,
        { fromId: fromIdInt, toId: toIdInt }
      );

      if (checkResult.records.length === 0) {
        return res.status(404).json({ error: 'One or both nodes not found' });
      }

      let query;
      let params = { fromId: fromIdInt, toId: toIdInt, type };

      if (properties && Object.keys(properties).length > 0) {
        const propertyKeys = Object.keys(properties);
        const setClause = propertyKeys.map((key) => `r.${key} = $${key}`).join(', ');
        query = `MATCH (a), (b) WHERE ID(a) = $fromId AND ID(b) = $toId CREATE (a)-[r:${type} {${setClause}}]->(b) RETURN a, r, b`;
        Object.assign(params, properties);
      } else {
        query = `MATCH (a), (b) WHERE ID(a) = $fromId AND ID(b) = $toId CREATE (a)-[r:${type}]->(b) RETURN a, r, b`;
      }

      const result = await session.run(query, params);

      if (result.records.length === 0) {
        return res.status(500).json({ error: 'Failed to create relationship' });
      }

      const rel = result.records[0].get('r');

      res.status(201).json({
        id: rel.identity.toString(),
        type: rel.type,
        properties: rel.properties,
        from: fromId,
        to: toId
      });
    } catch (error) {
      console.error('Error creating relationship:', error);
      res.status(500).json({ error: 'Failed to create relationship' });
    } finally {
      await session.close();
    }
  }

  async deleteNode(req, res) {
    const session = database.getSession();
    const { id } = req.params;

    try {
      const nodeId = parseInt(id);

      const checkResult = await session.run(
        `MATCH (n) WHERE ID(n) = $id RETURN n`,
        { id: nodeId }
      );

      if (checkResult.records.length === 0) {
        return res.status(404).json({ error: 'Node not found' });
      }

      await session.run(
        `MATCH (n) WHERE ID(n) = $id DETACH DELETE n`,
        { id: nodeId }
      );

      res.json({ message: 'Node deleted successfully', id });
    } catch (error) {
      console.error('Error deleting node:', error);
      res.status(500).json({ error: 'Failed to delete node' });
    } finally {
      await session.close();
    }
  }

  async updateNode(req, res) {
    const session = database.getSession();
    const { id } = req.params;
    const { labels, properties } = req.body;

    if (!properties || typeof properties !== 'object') {
      return res.status(400).json({ error: 'Properties object is required' });
    }

    try {
      const nodeId = parseInt(id);

      // Check if node exists
      const checkResult = await session.run(
        `MATCH (n) WHERE ID(n) = $id RETURN n`,
        { id: nodeId }
      );

      if (checkResult.records.length === 0) {
        return res.status(404).json({ error: 'Node not found' });
      }

      // Filter out empty string values and create SET clause
      const validProperties = {};
      Object.entries(properties).forEach(([key, value]) => {
        if (value !== '' && value !== null && value !== undefined) {
          validProperties[key] = value;
        }
      });

      if (Object.keys(validProperties).length === 0) {
        return res.status(400).json({ error: 'At least one valid property is required' });
      }

      const propertyKeys = Object.keys(validProperties);
      const setClause = propertyKeys.map((key) => `n.${key} = $${key}`).join(', ');
      const query = `MATCH (n) WHERE ID(n) = $id SET ${setClause} RETURN n`;

      const params = { id: nodeId, ...validProperties };

      const result = await session.run(query, params);

      if (result.records.length === 0) {
        return res.status(500).json({ error: 'Failed to update node' });
      }

      const node = result.records[0].get('n');

      res.json({
        id: node.identity.toString(),
        labels: node.labels,
        properties: node.properties
      });
    } catch (error) {
      console.error('Error updating node:', error);
      res.status(500).json({ error: 'Failed to update node' });
    } finally {
      await session.close();
    }
  }

  async deleteRelationship(req, res) {
    const session = database.getSession();
    const { id } = req.params;

    try {
      const relId = parseInt(id);

      // Check if relationship exists
      const checkResult = await session.run(
        `MATCH ()-[r]->() WHERE ID(r) = $id RETURN r`,
        { id: relId }
      );

      if (checkResult.records.length === 0) {
        return res.status(404).json({ error: 'Relationship not found' });
      }

      await session.run(
        `MATCH ()-[r]->() WHERE ID(r) = $id DELETE r`,
        { id: relId }
      );

      res.json({ message: 'Relationship deleted successfully', id });
    } catch (error) {
      console.error('Error deleting relationship:', error);
      res.status(500).json({ error: 'Failed to delete relationship' });
    } finally {
      await session.close();
    }
  }
}

module.exports = new GraphController();

