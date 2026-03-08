import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Box,
  AppBar,
  Toolbar,
  Typography,
  TextField,
  Button,
  Drawer,
  List,
  ListItem,
  ListItemText,
  Paper,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Chip,
  Avatar,
  Divider,
  InputAdornment,
  Tooltip,
  Fade,
  useTheme,
  useMediaQuery,
  Grid,
  Alert,
  Snackbar
} from '@mui/material';
import {
  Delete as DeleteIcon,
  Add as AddIcon,
  Search as SearchIcon,
  Person as PersonIcon,
  Business as CompanyIcon,
  Folder as ProjectIcon,
  Computer as TechIcon,
  Close as CloseIcon,
  Refresh as RefreshIcon,
  AccountTree as GraphIcon,
  Map as MapIcon,
  Edit as EditIcon,
  LinkOff as UnlinkIcon
} from '@mui/icons-material';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  addEdge,
  Handle,
  Position,
  MarkerType
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { graphAPI } from './services/api';

// Custom Node Component
function CustomNode({ data, selected }) {
  const getIcon = () => {
    if (data.labels.includes('Person')) return <PersonIcon />;
    if (data.labels.includes('Company')) return <CompanyIcon />;
    if (data.labels.includes('Project')) return <ProjectIcon />;
    if (data.labels.includes('Technology')) return <TechIcon />;
    return <PersonIcon />;
  };

  const getColor = () => {
    if (data.labels.includes('Person')) return '#FF6B6B';
    if (data.labels.includes('Company')) return '#4ECDC4';
    if (data.labels.includes('Project')) return '#45B7D1';
    if (data.labels.includes('Technology')) return '#96CEB4';
    return '#FFEAA7';
  };

  return (
    <Box
      sx={{
        padding: '12px 16px',
        borderRadius: '12px',
        background: 'linear-gradient(135deg, rgba(255,255,255,0.95) 0%, rgba(240,240,250,0.95) 100%)',
        border: `2px solid ${selected ? '#667eea' : getColor()}`,
        boxShadow: selected 
          ? '0 8px 32px rgba(102, 126, 234, 0.4)' 
          : '0 4px 16px rgba(0,0,0,0.1)',
        minWidth: '120px',
        transition: 'all 0.3s ease',
        transform: selected ? 'scale(1.05)' : 'scale(1)',
        backdropFilter: 'blur(10px)',
      }}
    >
      <Handle type="target" position={Position.Top} style={{ background: getColor() }} />
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Avatar 
          sx={{ 
            bgcolor: getColor(), 
            width: 32, 
            height: 32,
            boxShadow: '0 2px 8px rgba(0,0,0,0.15)'
          }}
        >
          {getIcon()}
        </Avatar>
        <Box>
          <Typography 
            variant="subtitle2" 
            sx={{ 
              fontWeight: 600, 
              color: '#333',
              fontSize: '13px',
              lineHeight: 1.2
            }}
          >
            {data.label}
          </Typography>
          <Typography 
            variant="caption" 
            sx={{ 
              color: '#666',
              fontSize: '10px'
            }}
          >
            {data.labels[0]}
          </Typography>
        </Box>
      </Box>
      <Handle type="source" position={Position.Bottom} style={{ background: getColor() }} />
    </Box>
  );
}

const nodeTypes = { custom: CustomNode };

// Default properties for each node type
const defaultProperties = {
  Person: { name: '', age: '', email: '', occupation: '', city: '' },
  Company: { name: '', industry: '', location: '', founded: '', employees: '' },
  Project: { name: '', status: '', budget: '', deadline: '', priority: '' },
  Technology: { name: '', type: '', version: '', popularity: '' }
};

function App() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [selectedNode, setSelectedNode] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [nodeDialogOpen, setNodeDialogOpen] = useState(false);
  const [editNodeDialogOpen, setEditNodeDialogOpen] = useState(false);
  const [relationshipDialogOpen, setRelationshipDialogOpen] = useState(false);
  const [newNode, setNewNode] = useState({ labels: ['Person'], properties: { ...defaultProperties.Person } });
  const [editNode, setEditNode] = useState({ id: '', labels: [], properties: {} });
  const [newRelationship, setNewRelationship] = useState({
    fromId: '',
    toId: '',
    type: 'WORKS_WITH',
    properties: {}
  });
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({ totalNodes: 0, totalEdges: 0 });
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

  const showSnackbar = (message, severity = 'success') => {
    setSnackbar({ open: true, message, severity });
  };

  const fetchGraphData = useCallback(async () => {
    setLoading(true);
    try {
      const response = await graphAPI.getAllNodes();
      const { nodes: graphNodes, edges: graphEdges } = response.data;
      
      // Convert to React Flow format with better layout
      const flowNodes = graphNodes.map((node, index) => {
        // Calculate position in a circular layout with grouping by label
        const labelGroups = {};
        graphNodes.forEach(n => {
          const label = n.labels[0] || 'Other';
          if (!labelGroups[label]) labelGroups[label] = [];
          labelGroups[label].push(n);
        });
        
        let groupIndex = 0;
        let groupTotal = 0;
        let groupOffset = 0;
        
        Object.keys(labelGroups).sort().forEach((label, groupIdx) => {
          if (node.labels.includes(label) || (node.labels[0] === label)) {
            groupIndex = groupIdx;
            groupTotal = labelGroups[label].length;
            groupOffset = labelGroups[label].indexOf(node);
          }
        });
        
        const totalGroups = Object.keys(labelGroups).length;
        const groupAngle = (2 * Math.PI * groupIndex) / totalGroups;
        const radius = Math.min(350, 60 * Math.sqrt(graphNodes.length));
        
        const nodeAngle = groupAngle + (groupOffset / Math.max(groupTotal, 1)) * (2 * Math.PI / totalGroups);
        const x = 450 + radius * Math.cos(nodeAngle);
        const y = 350 + radius * Math.sin(nodeAngle);
        
        return {
          id: node.id,
          type: 'custom',
          position: { x, y },
          data: {
            label: node.properties.name || node.properties.title || node.id,
            labels: node.labels,
            properties: node.properties
          },
          selected: false
        };
      });

      const flowEdges = graphEdges.map((edge, index) => ({
        id: `e${index}-${edge.from}-${edge.to}`,
        source: edge.from,
        target: edge.to,
        label: edge.label,
        type: 'smoothstep',
        animated: true,
        style: { stroke: '#667eea', strokeWidth: 2 },
        labelStyle: { fill: '#666', fontWeight: 500 },
        labelBgStyle: { fill: '#fff', fillOpacity: 0.9 },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: '#667eea'
        }
      }));

      setNodes(flowNodes);
      setEdges(flowEdges);
      setStats({ totalNodes: graphNodes.length, totalEdges: graphEdges.length });
    } catch (error) {
      console.error('Error fetching graph data:', error);
      showSnackbar('Failed to fetch graph data', 'error');
    } finally {
      setLoading(false);
    }
  }, [setNodes, setEdges]);

  useEffect(() => {
    fetchGraphData();
  }, [fetchGraphData]);

  const onConnect = useCallback(
    (params) => setEdges((eds) => addEdge({ 
      ...params, 
      animated: true,
      style: { stroke: '#667eea', strokeWidth: 2 },
      markerEnd: { type: MarkerType.ArrowClosed, color: '#667eea' }
    }, eds)),
    [setEdges]
  );

  const handleNodeClick = useCallback(async (event, node) => {
    try {
      const response = await graphAPI.getNodeDetails(node.id);
      setSelectedNode(response.data);
      setDrawerOpen(true);
    } catch (error) {
      console.error('Error fetching node details:', error);
      showSnackbar('Failed to fetch node details', 'error');
    }
  }, []);

  const handleSearch = async () => {
    if (!searchQuery) return;
    
    try {
      const response = await graphAPI.searchNodes(searchQuery);
      setSearchResults(response.data);
    } catch (error) {
      console.error('Error searching nodes:', error);
      showSnackbar('Failed to search nodes', 'error');
    }
  };

  const handleCreateNode = async () => {
    // Validate required fields
    const label = newNode.labels[0];
    const requiredField = label === 'Person' ? 'name' : label === 'Company' ? 'name' : label === 'Project' ? 'name' : 'name';
    
    if (!newNode.properties[requiredField]) {
      showSnackbar(`${requiredField} is required`, 'error');
      return;
    }

    try {
      await graphAPI.createNode(newNode);
      setNodeDialogOpen(false);
      setNewNode({ labels: ['Person'], properties: { ...defaultProperties.Person } });
      fetchGraphData();
      showSnackbar('Node created successfully', 'success');
    } catch (error) {
      console.error('Error creating node:', error);
      showSnackbar('Failed to create node', 'error');
    }
  };

  const handleUpdateNode = async () => {
    const requiredField = editNode.labels[0] === 'Person' ? 'name' : 'name';
    
    if (!editNode.properties[requiredField]) {
      showSnackbar(`${requiredField} is required`, 'error');
      return;
    }

    try {
      await graphAPI.updateNode(editNode.id, { properties: editNode.properties });
      setEditNodeDialogOpen(false);
      fetchGraphData();
      
      // Refresh selected node details
      if (selectedNode) {
        const response = await graphAPI.getNodeDetails(selectedNode.id);
        setSelectedNode(response.data);
      }
      showSnackbar('Node updated successfully', 'success');
    } catch (error) {
      console.error('Error updating node:', error);
      showSnackbar('Failed to update node', 'error');
    }
  };

  const handleCreateRelationship = async () => {
    if (!newRelationship.fromId || !newRelationship.toId || !newRelationship.type) {
      showSnackbar('Please fill all required fields', 'error');
      return;
    }

    try {
      await graphAPI.createRelationship(newRelationship);
      setRelationshipDialogOpen(false);
      setNewRelationship({
        fromId: '',
        toId: '',
        type: 'WORKS_WITH',
        properties: {}
      });
      fetchGraphData();
      showSnackbar('Relationship created successfully', 'success');
    } catch (error) {
      console.error('Error creating relationship:', error);
      showSnackbar('Failed to create relationship', 'error');
    }
  };

  const handleDeleteNode = async (id) => {
    try {
      await graphAPI.deleteNode(id);
      setDrawerOpen(false);
      fetchGraphData();
      showSnackbar('Node deleted successfully', 'success');
    } catch (error) {
      console.error('Error deleting node:', error);
      showSnackbar('Failed to delete node', 'error');
    }
  };

  const handleDeleteRelationship = async (relId) => {
    try {
      await graphAPI.deleteRelationship(relId);
      // Refresh selected node details to update connections
      if (selectedNode) {
        const response = await graphAPI.getNodeDetails(selectedNode.id);
        setSelectedNode(response.data);
      }
      fetchGraphData();
      showSnackbar('Relationship deleted successfully', 'success');
    } catch (error) {
      console.error('Error deleting relationship:', error);
      showSnackbar('Failed to delete relationship', 'error');
    }
  };

  const openEditDialog = () => {
    if (selectedNode) {
      setEditNode({
        id: selectedNode.id,
        labels: selectedNode.labels,
        properties: { ...selectedNode.properties }
      });
      setEditNodeDialogOpen(true);
    }
  };

  const handleNodeTypeChange = (type) => {
    setNewNode({ 
      labels: [type], 
      properties: { ...defaultProperties[type] } 
    });
  };

  const handlePropertyChange = (isEdit = false, key, value) => {
    if (isEdit) {
      setEditNode({
        ...editNode,
        properties: { ...editNode.properties, [key]: value }
      });
    } else {
      setNewNode({
        ...newNode,
        properties: { ...newNode.properties, [key]: value }
      });
    }
  };

  const nodeTypesList = useMemo(() => nodes.map(n => n.id), [nodes]);

  // Get properties for each node type
  const getPropertyFields = (nodeType, isEdit = false) => {
    const properties = isEdit ? editNode.properties : newNode.properties;
    const label = isEdit ? editNode.labels[0] : nodeType;
    
    switch (label) {
      case 'Person':
        return (
          <>
            <TextField
              fullWidth
              margin="normal"
              label="Name *"
              value={properties.name || ''}
              onChange={(e) => handlePropertyChange(isEdit, 'name', e.target.value)}
            />
            <TextField
              fullWidth
              margin="normal"
              label="Age"
              type="number"
              value={properties.age || ''}
              onChange={(e) => handlePropertyChange(isEdit, 'age', e.target.value)}
            />
            <TextField
              fullWidth
              margin="normal"
              label="Email"
              value={properties.email || ''}
              onChange={(e) => handlePropertyChange(isEdit, 'email', e.target.value)}
            />
            <TextField
              fullWidth
              margin="normal"
              label="Occupation"
              value={properties.occupation || ''}
              onChange={(e) => handlePropertyChange(isEdit, 'occupation', e.target.value)}
            />
            <TextField
              fullWidth
              margin="normal"
              label="City"
              value={properties.city || ''}
              onChange={(e) => handlePropertyChange(isEdit, 'city', e.target.value)}
            />
          </>
        );
      case 'Company':
        return (
          <>
            <TextField
              fullWidth
              margin="normal"
              label="Company Name *"
              value={properties.name || ''}
              onChange={(e) => handlePropertyChange(isEdit, 'name', e.target.value)}
            />
            <TextField
              fullWidth
              margin="normal"
              label="Industry"
              value={properties.industry || ''}
              onChange={(e) => handlePropertyChange(isEdit, 'industry', e.target.value)}
            />
            <TextField
              fullWidth
              margin="normal"
              label="Location"
              value={properties.location || ''}
              onChange={(e) => handlePropertyChange(isEdit, 'location', e.target.value)}
            />
            <TextField
              fullWidth
              margin="normal"
              label="Founded Year"
              type="number"
              value={properties.founded || ''}
              onChange={(e) => handlePropertyChange(isEdit, 'founded', e.target.value)}
            />
            <TextField
              fullWidth
              margin="normal"
              label="Employees"
              type="number"
              value={properties.employees || ''}
              onChange={(e) => handlePropertyChange(isEdit, 'employees', e.target.value)}
            />
          </>
        );
      case 'Project':
        return (
          <>
            <TextField
              fullWidth
              margin="normal"
              label="Project Name *"
              value={properties.name || ''}
              onChange={(e) => handlePropertyChange(isEdit, 'name', e.target.value)}
            />
            <FormControl fullWidth margin="normal">
              <InputLabel>Status</InputLabel>
              <Select
                value={properties.status || ''}
                onChange={(e) => handlePropertyChange(isEdit, 'status', e.target.value)}
                label="Status"
              >
                <MenuItem value="Planning">Planning</MenuItem>
                <MenuItem value="In Progress">In Progress</MenuItem>
                <MenuItem value="Active">Active</MenuItem>
                <MenuItem value="Completed">Completed</MenuItem>
                <MenuItem value="On Hold">On Hold</MenuItem>
              </Select>
            </FormControl>
            <TextField
              fullWidth
              margin="normal"
              label="Budget"
              type="number"
              value={properties.budget || ''}
              onChange={(e) => handlePropertyChange(isEdit, 'budget', e.target.value)}
            />
            <TextField
              fullWidth
              margin="normal"
              label="Deadline"
              type="date"
              value={properties.deadline || ''}
              onChange={(e) => handlePropertyChange(isEdit, 'deadline', e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
            <FormControl fullWidth margin="normal">
              <InputLabel>Priority</InputLabel>
              <Select
                value={properties.priority || ''}
                onChange={(e) => handlePropertyChange(isEdit, 'priority', e.target.value)}
                label="Priority"
              >
                <MenuItem value="Low">Low</MenuItem>
                <MenuItem value="Medium">Medium</MenuItem>
                <MenuItem value="High">High</MenuItem>
                <MenuItem value="Critical">Critical</MenuItem>
              </Select>
            </FormControl>
          </>
        );
      case 'Technology':
        return (
          <>
            <TextField
              fullWidth
              margin="normal"
              label="Technology Name *"
              value={properties.name || ''}
              onChange={(e) => handlePropertyChange(isEdit, 'name', e.target.value)}
            />
            <FormControl fullWidth margin="normal">
              <InputLabel>Type</InputLabel>
              <Select
                value={properties.type || ''}
                onChange={(e) => handlePropertyChange(isEdit, 'type', e.target.value)}
                label="Type"
              >
                <MenuItem value="Frontend">Frontend</MenuItem>
                <MenuItem value="Backend">Backend</MenuItem>
                <MenuItem value="Database">Database</MenuItem>
                <MenuItem value="DevOps">DevOps</MenuItem>
                <MenuItem value="Language">Language</MenuItem>
                <MenuItem value="Framework">Framework</MenuItem>
              </Select>
            </FormControl>
            <TextField
              fullWidth
              margin="normal"
              label="Version"
              value={properties.version || ''}
              onChange={(e) => handlePropertyChange(isEdit, 'version', e.target.value)}
            />
            <FormControl fullWidth margin="normal">
              <InputLabel>Popularity</InputLabel>
              <Select
                value={properties.popularity || ''}
                onChange={(e) => handlePropertyChange(isEdit, 'popularity', e.target.value)}
                label="Popularity"
              >
                <MenuItem value="Low">Low</MenuItem>
                <MenuItem value="Medium">Medium</MenuItem>
                <MenuItem value="High">High</MenuItem>
              </Select>
            </FormControl>
          </>
        );
      default:
        return (
          <TextField
            fullWidth
            margin="normal"
            label="Name *"
            value={properties.name || ''}
            onChange={(e) => handlePropertyChange(isEdit, 'name', e.target.value)}
          />
        );
    }
  };

  return (
    <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column', bgcolor: '#f5f7fa' }}>
      {/* App Bar */}
      <AppBar 
        position="static" 
        sx={{ 
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          boxShadow: '0 4px 20px rgba(102, 126, 234, 0.4)'
        }}
      >
        <Toolbar>
          <GraphIcon sx={{ mr: 2 }} />
          <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 600 }}>
            Neo4j Graph Manager
          </Typography>
          
          <Chip 
            icon={<PersonIcon />} 
            label={`${stats.totalNodes} Nodes`} 
            sx={{ mr: 1, bgcolor: 'rgba(255,255,255,0.2)', color: 'white' }}
          />
          <Chip 
            icon={<MapIcon />} 
            label={`${stats.totalEdges} Edges`}
            sx={{ mr: 2, bgcolor: 'rgba(255,255,255,0.2)', color: 'white' }}
          />
          
          <Tooltip title="Refresh">
            <IconButton color="inherit" onClick={fetchGraphData} sx={{ mr: 1 }}>
              <RefreshIcon />
            </IconButton>
          </Tooltip>
          
          <Button 
            color="inherit" 
            onClick={() => setNodeDialogOpen(true)}
            startIcon={<AddIcon />}
            sx={{ bgcolor: 'rgba(255,255,255,0.2)', '&:hover': { bgcolor: 'rgba(255,255,255,0.3)' } }}
          >
            Add Node
          </Button>
          <Button 
            color="inherit" 
            onClick={() => setRelationshipDialogOpen(true)}
            startIcon={<AddIcon />}
            sx={{ ml: 1, bgcolor: 'rgba(255,255,255,0.2)', '&:hover': { bgcolor: 'rgba(255,255,255,0.3)' } }}
          >
            Add Edge
          </Button>
        </Toolbar>
      </AppBar>

      {/* Main Content */}
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', p: 2, overflow: 'hidden' }}>
        {/* Search Bar */}
        <Paper 
          elevation={0}
          sx={{ 
            p: 2, 
            mb: 2, 
            borderRadius: '16px',
            background: 'white',
            boxShadow: '0 4px 20px rgba(0,0,0,0.08)'
          }}
        >
          <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
            <TextField
              fullWidth
              variant="outlined"
              placeholder="Search nodes by any property..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon color="action" />
                  </InputAdornment>
                ),
                sx: { borderRadius: '12px' }
              }}
            />
            <Button
              variant="contained"
              onClick={handleSearch}
              sx={{ 
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                px: 4,
                '&:hover': {
                  background: 'linear-gradient(135deg, #5a6fd6 0%, #6a4190 100%)'
                }
              }}
            >
              Search
            </Button>
          </Box>
          
          {searchResults.length > 0 && (
            <Fade in>
              <Box sx={{ mt: 2 }}>
                <Typography variant="subtitle2" color="textSecondary" sx={{ mb: 1 }}>
                  Search Results ({searchResults.length}):
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {searchResults.map(node => (
                    <Chip
                      key={node.id}
                      label={`${node.properties.name || node.id}`}
                      onClick={() => handleNodeClick(null, { id: node.id })}
                      sx={{
                        bgcolor: '#f0f4ff',
                        '&:hover': { bgcolor: '#e0e8ff' }
                      }}
                    />
                  ))}
                </Box>
              </Box>
            </Fade>
          )}
        </Paper>

        {/* Graph Canvas */}
        <Paper 
          elevation={0}
          sx={{ 
            flex: 1, 
            borderRadius: '16px',
            overflow: 'hidden',
            background: 'white',
            boxShadow: '0 4px 20px rgba(0,0,0,0.08)'
          }}
        >
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={handleNodeClick}
            nodeTypes={nodeTypes}
            fitView
            fitViewOptions={{ padding: 0.2 }}
            attributionPosition="bottom-left"
            proOptions={{ hideAttribution: true }}
          >
            <Background 
              color="#e0e0e0" 
              gap={20} 
              size={1}
              style={{ background: '#fafbfc' }}
            />
            <Controls 
              style={{ 
                background: 'white', 
                borderRadius: '12px',
                boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
              }}
            />
            {!isMobile && (
              <MiniMap
                nodeColor={(node) => {
                  if (node.data.labels.includes('Person')) return '#FF6B6B';
                  if (node.data.labels.includes('Company')) return '#4ECDC4';
                  if (node.data.labels.includes('Project')) return '#45B7D1';
                  if (node.data.labels.includes('Technology')) return '#96CEB4';
                  return '#FFEAA7';
                }}
                maskColor="rgba(0,0,0,0.1)"
                style={{
                  background: 'white',
                  borderRadius: '12px',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                }}
              />
            )}
          </ReactFlow>
        </Paper>
      </Box>

      {/* Node Details Drawer */}
      <Drawer
        anchor="right"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        PaperProps={{
          sx: { 
            width: { xs: '100%', sm: 420 },
            bgcolor: '#f8f9fa'
          }
        }}
      >
        {selectedNode && (
          <Box sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
              <Typography variant="h5" sx={{ fontWeight: 600, color: '#333' }}>
                Node Details
              </Typography>
              <IconButton onClick={() => setDrawerOpen(false)}>
                <CloseIcon />
              </IconButton>
            </Box>
            
            <Paper 
              elevation={0}
              sx={{ 
                p: 3, 
                borderRadius: '16px',
                background: 'white',
                boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
                mb: 3
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                <Avatar 
                  sx={{ 
                    width: 56, 
                    height: 56,
                    bgcolor: selectedNode.labels.includes('Person') ? '#FF6B6B' :
                           selectedNode.labels.includes('Company') ? '#4ECDC4' :
                           selectedNode.labels.includes('Project') ? '#45B7D1' : '#96CEB4'
                  }}
                >
                  {selectedNode.labels.includes('Person') ? <PersonIcon /> :
                   selectedNode.labels.includes('Company') ? <CompanyIcon /> :
                   selectedNode.labels.includes('Project') ? <ProjectIcon /> : <TechIcon />}
                </Avatar>
                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>
                    {selectedNode.properties.name || selectedNode.properties.title || selectedNode.id}
                  </Typography>
                  <Chip 
                    label={selectedNode.labels.join(', ')} 
                    size="small"
                    sx={{ mt: 0.5 }}
                  />
                </Box>
              </Box>
              
              <Divider sx={{ my: 2 }} />
              
              <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2, color: '#666' }}>
                Properties
              </Typography>
              <List dense>
                {Object.entries(selectedNode.properties).map(([key, value]) => (
                  <ListItem key={key} sx={{ px: 0 }}>
                    <ListItemText 
                      primary={key} 
                      secondary={String(value)}
                      primaryTypographyProps={{ 
                        variant: 'caption', 
                        color: 'textSecondary',
                        fontWeight: 600
                      }}
                      secondaryTypographyProps={{ 
                        variant: 'body2',
                        color: '#333'
                      }}
                    />
                  </ListItem>
                ))}
              </List>
            </Paper>

            <Paper 
              elevation={0}
              sx={{ 
                p: 3, 
                borderRadius: '16px',
                background: 'white',
                boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
                mb: 3
              }}
            >
              <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2, color: '#666' }}>
                Connections ({selectedNode.connections?.length || 0})
              </Typography>
              {selectedNode.connections && selectedNode.connections.length > 0 ? (
                <List dense>
                  {selectedNode.connections.map((conn, index) => (
                    <ListItem 
                      key={index} 
                      sx={{ 
                        px: 0,
                        bgcolor: conn.direction === 'out' ? '#f0f9ff' : '#fff5f5',
                        borderRadius: '8px',
                        mb: 1
                      }}
                    >
                      <ListItemText
                        primary={
                          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <Chip 
                                label={conn.type} 
                                size="small"
                                color={conn.direction === 'out' ? 'primary' : 'secondary'}
                                sx={{ fontSize: '11px' }}
                              />
                              <Typography variant="body2">
                                {conn.node?.properties?.name || conn.node?.id}
                              </Typography>
                            </Box>
                            <Tooltip title="Delete Connection">
                              <IconButton 
                                size="small" 
                                color="error"
                                onClick={() => handleDeleteRelationship(conn.relationshipId)}
                              >
                                <UnlinkIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </Box>
                        }
                      />
                    </ListItem>
                  ))}
                </List>
              ) : (
                <Typography variant="body2" color="textSecondary">
                  No connections
                </Typography>
              )}
            </Paper>

            <Box sx={{ display: 'flex', gap: 2 }}>
              <Button
                fullWidth
                variant="contained"
                color="primary"
                startIcon={<EditIcon />}
                onClick={openEditDialog}
                sx={{ 
                  borderRadius: '12px',
                  py: 1.5,
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                }}
              >
                Edit Node
              </Button>
              <Button
                fullWidth
                variant="contained"
                color="error"
                startIcon={<DeleteIcon />}
                onClick={() => handleDeleteNode(selectedNode.id)}
                sx={{ 
                  borderRadius: '12px',
                  py: 1.5
                }}
              >
                Delete Node
              </Button>
            </Box>
          </Box>
        )}
      </Drawer>

      {/* Create Node Dialog */}
      <Dialog 
        open={nodeDialogOpen} 
        onClose={() => setNodeDialogOpen(false)}
        PaperProps={{ sx: { borderRadius: '16px', minWidth: 450, maxHeight: '80vh' } }}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 600 }}>Create New Node</DialogTitle>
        <DialogContent>
          <FormControl fullWidth margin="normal">
            <InputLabel>Node Type</InputLabel>
            <Select
              value={newNode.labels[0]}
              onChange={(e) => handleNodeTypeChange(e.target.value)}
              sx={{ borderRadius: '8px' }}
              label="Node Type"
            >
              <MenuItem value="Person">Person</MenuItem>
              <MenuItem value="Company">Company</MenuItem>
              <MenuItem value="Project">Project</MenuItem>
              <MenuItem value="Technology">Technology</MenuItem>
            </Select>
          </FormControl>
          
          <Divider sx={{ my: 2 }} />
          
          <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1, color: '#666' }}>
            Properties
          </Typography>
          
          {getPropertyFields(newNode.labels[0])}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setNodeDialogOpen(false)}>Cancel</Button>
          <Button 
            onClick={handleCreateNode} 
            color="primary" 
            variant="contained"
            sx={{ borderRadius: '8px' }}
          >
            Create
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit Node Dialog */}
      <Dialog 
        open={editNodeDialogOpen} 
        onClose={() => setEditNodeDialogOpen(false)}
        PaperProps={{ sx: { borderRadius: '16px', minWidth: 450, maxHeight: '80vh' } }}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 600 }}>Edit Node</DialogTitle>
        <DialogContent>
          <Alert severity="info" sx={{ mb: 2 }}>
            You are editing: <strong>{editNode.labels?.join(', ')}</strong>
          </Alert>
          
          {getPropertyFields(editNode.labels[0], true)}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setEditNodeDialogOpen(false)}>Cancel</Button>
          <Button 
            onClick={handleUpdateNode} 
            color="primary" 
            variant="contained"
            sx={{ borderRadius: '8px' }}
          >
            Save Changes
          </Button>
        </DialogActions>
      </Dialog>

      {/* Create Relationship Dialog */}
      <Dialog 
        open={relationshipDialogOpen} 
        onClose={() => setRelationshipDialogOpen(false)}
        PaperProps={{ sx: { borderRadius: '16px', minWidth: 400 } }}
      >
        <DialogTitle sx={{ fontWeight: 600 }}>Create New Relationship</DialogTitle>
        <DialogContent>
          <FormControl fullWidth margin="normal">
            <InputLabel>From Node</InputLabel>
            <Select
              value={newRelationship.fromId}
              onChange={(e) => setNewRelationship({ ...newRelationship, fromId: e.target.value })}
              sx={{ borderRadius: '8px' }}
              label="From Node"
            >
              {nodes.map(node => (
                <MenuItem key={node.id} value={node.id}>
                  {node.data.label} ({node.data.labels[0]})
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          
          <FormControl fullWidth margin="normal">
            <InputLabel>To Node</InputLabel>
            <Select
              value={newRelationship.toId}
              onChange={(e) => setNewRelationship({ ...newRelationship, toId: e.target.value })}
              sx={{ borderRadius: '8px' }}
              label="To Node"
            >
              {nodes.map(node => (
                <MenuItem key={node.id} value={node.id}>
                  {node.data.label} ({node.data.labels[0]})
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          
          <FormControl fullWidth margin="normal">
            <InputLabel>Relationship Type</InputLabel>
            <Select
              value={newRelationship.type}
              onChange={(e) => setNewRelationship({ ...newRelationship, type: e.target.value })}
              sx={{ borderRadius: '8px' }}
              label="Relationship Type"
            >
              <MenuItem value="WORKS_AT">Works At</MenuItem>
              <MenuItem value="WORKS_ON">Works On</MenuItem>
              <MenuItem value="DEVELOPS">Develops</MenuItem>
              <MenuItem value="USES">Uses</MenuItem>
              <MenuItem value="COLLEAGUE_OF">Colleague Of</MenuItem>
              <MenuItem value="OWNS">Owns</MenuItem>
              <MenuItem value="MANAGES">Manages</MenuItem>
              <MenuItem value="PARTICIPATES_IN">Participates In</MenuItem>
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setRelationshipDialogOpen(false)}>Cancel</Button>
          <Button 
            onClick={handleCreateRelationship} 
            color="primary" 
            variant="contained"
            sx={{ borderRadius: '8px' }}
          >
            Create
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar for notifications */}
      <Snackbar 
        open={snackbar.open} 
        autoHideDuration={4000} 
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert 
          onClose={() => setSnackbar({ ...snackbar, open: false })} 
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}

export default App;

