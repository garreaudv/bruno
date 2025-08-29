# Team Collections - Setup Guide

Este directorio contiene las configuraciones y ejemplos para implementar Team Collections en Bruno.

## 🚀 **Quick Start**

### 1. Git Repository Approach (Recomendado para empezar)

1. **Crear repositorio de team collections:**
```bash
mkdir my-team-bruno-collections
cd my-team-bruno-collections
git init

# Crear estructura de ejemplo
mkdir -p api-backend/auth
mkdir -p api-backend/users
mkdir -p frontend-api/components
```

2. **Crear collections de ejemplo:**

**api-backend/bruno.json:**
```json
{
  "version": "1",
  "name": "Backend API",
  "type": "collection",
  "ignore": ["node_modules", ".git"]
}
```

**api-backend/auth/login.bru:**
```
meta {
  name: Login
  type: http
  seq: 1
}

post {
  url: {{baseUrl}}/auth/login
  body: json
  auth: none
}

body:json {
  {
    "email": "{{userEmail}}",
    "password": "{{userPassword}}"
  }
}

tests {
  test("should return 200", function() {
    expect(res.getStatus()).to.equal(200);
  });
  
  test("should have access token", function() {
    expect(res.getBody().access_token).to.be.a('string');
  });
}
```

3. **Configurar variables de entorno del equipo:**

**api-backend/environments/dev.bru:**
```
vars {
  baseUrl: https://api-dev.company.com
  userEmail: dev@company.com
  userPassword: dev-password
}
```

**api-backend/environments/staging.bru:**
```
vars {
  baseUrl: https://api-staging.company.com
  userEmail: staging@company.com
  userPassword: staging-password
}
```

### 2. Conectar el equipo

1. **Subir a Git:**
```bash
git add .
git commit -m "Initial team collections"
git remote add origin https://github.com/your-team/bruno-collections.git
git push -u origin main
```

2. **En Bruno:**
   - Ir a Welcome screen
   - Click en "Team Collections" 🤝
   - Seleccionar "Git Repository"
   - Pegar URL: `https://github.com/your-team/bruno-collections.git`
   - Agregar access token si es repo privado
   - Click "Connect & Sync"

## 📁 **Estructura Recomendada**

```
team-bruno-collections/
├── README.md
├── api-backend/
│   ├── bruno.json
│   ├── auth/
│   │   ├── login.bru
│   │   ├── refresh-token.bru
│   │   └── logout.bru
│   ├── users/
│   │   ├── get-users.bru
│   │   ├── create-user.bru
│   │   └── update-user.bru
│   └── environments/
│       ├── dev.bru
│       ├── staging.bru
│       └── prod.bru
├── frontend-api/
│   ├── bruno.json
│   ├── components/
│   └── pages/
└── shared-docs/
    ├── api-guidelines.md
    ├── testing-standards.md
    └── onboarding.md
```

## 🔧 **Configuración Avanzada**

### Variables Globales del Equipo
Crear un archivo `global-vars.bru` en la raíz:

```
vars {
  # Shared across all collections
  teamName: "Backend Team"
  defaultTimeout: 30000
  
  # Environment URLs
  devDomain: "dev.company.com"
  stagingDomain: "staging.company.com"
  prodDomain: "company.com"
}
```

### Scripts de Pre/Post Request
```javascript
// En cualquier .bru file
pre-request {
  // Auto-refresh token if expired
  if (bru.getVar("token_expires") < Date.now()) {
    await bru.request("auth/refresh-token");
  }
  
  // Add team headers
  bru.setHeader("X-Team", bru.getVar("teamName"));
  bru.setHeader("X-Request-ID", Date.now().toString());
}

post-response {
  // Save token if login
  if (res.getBody().access_token) {
    bru.setVar("authToken", res.getBody().access_token);
    bru.setVar("token_expires", Date.now() + (res.getBody().expires_in * 1000));
  }
}
```

## 👥 **Workflows del Equipo**

### Para Desarrolladores
1. Clonar collections una vez
2. Auto-sync cada 5 minutos
3. Solo lectura de collections del equipo
4. Crear collections locales para desarrollo personal

### Para Team Leads
1. Crear/modificar collections en el repo
2. Commit cambios
3. Push a main branch
4. El equipo recibe updates automáticamente

### Para DevOps
1. Integrar con CI/CD
2. Ejecutar tests automáticamente
3. Deploy de collections a diferentes entornos

## 🔐 **Seguridad**

### Secrets Management
- No commitear passwords/tokens reales
- Usar variables de entorno: `{{process.env.API_KEY}}`
- Configurar secrets por entorno

### Access Control
- Repo privado para collections sensibles
- Personal access tokens con permisos limitados
- Regular token rotation

## 🚀 **Próximas Features**

- [ ] Conflict resolution para cambios concurrentes
- [ ] Branch-based collections (dev/staging/prod)
- [ ] Team server con UI web
- [ ] Approval workflows para cambios
- [ ] Metrics y analytics de uso
- [ ] Integration con Slack/Teams para notificaciones
