const neo4j = require('neo4j-driver');
require('dotenv').config();

class Database {
  constructor() {
    this.driver = null;
  }

  async connect() {
    try {
      this.driver = neo4j.driver(
        process.env.NEO4J_URI,
        neo4j.auth.basic(process.env.NEO4J_USER, process.env.NEO4J_PASSWORD)
      );
      
      await this.driver.verifyConnectivity();
      console.log('✅ Connected to Neo4j successfully');
      
      // Initialize database with sample data
      await this.initializeData();
      
      return this.driver;
    } catch (error) {
      console.error('❌ Failed to connect to Neo4j:', error);
      throw error;
    }
  }

  async initializeData() {
    const session = this.driver.session();
    
    try {
      // Check if data already exists
      const checkResult = await session.run('MATCH (n) RETURN count(n) as count');
      const count = checkResult.records[0].get('count').toNumber();
      
      if (count > 0) {
        console.log('📊 Database already contains data, skipping initialization');
        return;
      }

      console.log('🔄 Initializing sample data...');
      
      // Create Person nodes
      await session.run(`
        CREATE (alice:Person {name: 'Alice Johnson', age: 28, occupation: 'Software Engineer', email: 'alice@example.com', city: 'San Francisco'})
        CREATE (bob:Person {name: 'Bob Smith', age: 32, occupation: 'Product Manager', email: 'bob@example.com', city: 'San Francisco'})
        CREATE (charlie:Person {name: 'Charlie Brown', age: 25, occupation: 'Data Scientist', email: 'charlie@example.com', city: 'New York'})
        CREATE (diana:Person {name: 'Diana Prince', age: 30, occupation: 'UX Designer', email: 'diana@example.com', city: 'Austin'})
        CREATE (eve:Person {name: 'Eve Adams', age: 35, occupation: 'DevOps Engineer', email: 'eve@example.com', city: 'Seattle'})
      `);
      
      // Create Company nodes
      await session.run(`
        CREATE (techcorp:Company {name: 'TechCorp', industry: 'Technology', location: 'San Francisco', founded: 2010, employees: 500})
        CREATE (datainc:Company {name: 'DataInc', industry: 'Data Analytics', location: 'New York', founded: 2015, employees: 200})
        CREATE (cloudsys:Company {name: 'CloudSys', industry: 'Cloud Computing', location: 'Seattle', founded: 2018, employees: 150})
      `);
      
      // Create Project nodes
      await session.run(`
        CREATE (project1:Project {name: 'AI Platform', status: 'Active', budget: 500000, deadline: '2024-12-31', priority: 'High'})
        CREATE (project2:Project {name: 'Mobile App', status: 'In Progress', budget: 250000, deadline: '2024-06-30', priority: 'Medium'})
        CREATE (project3:Project {name: 'Cloud Migration', status: 'Planning', budget: 300000, deadline: '2024-09-30', priority: 'High'})
      `);
      
      // Create Technology nodes
      await session.run(`
        CREATE (tech1:Technology {name: 'React', type: 'Frontend', version: '18.2.0', popularity: 'High'})
        CREATE (tech2:Technology {name: 'Node.js', type: 'Backend', version: '20.0.0', popularity: 'High'})
        CREATE (tech3:Technology {name: 'Python', type: 'Language', version: '3.11', popularity: 'High'})
        CREATE (tech4:Technology {name: 'Docker', type: 'DevOps', version: '24.0', popularity: 'Medium'})
        CREATE (tech5:Technology {name: 'Kubernetes', type: 'DevOps', version: '1.28', popularity: 'Medium'})
      `);
      
      console.log('✅ Sample data initialized successfully');
    } catch (error) {
      console.error('❌ Error initializing data:', error);
    } finally {
      await session.close();
    }
  }

  getSession() {
    return this.driver.session();
  }

  async close() {
    await this.driver.close();
  }
}

module.exports = new Database();

