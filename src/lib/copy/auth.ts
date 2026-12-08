export const authCopy = {
  loginTitle: "Iniciar sesión",
  registerTitle: "Registro",
  preparingLogin: "Preparando el ingreso.",
  preparingRegister: "Preparando el registro.",
  loginLead:
    "Entra con tu usuario y contraseña. Si perteneces a varias fincas, indica cuál usar.",
  registerLead:
    "Crea un perfil en la finca activa. Hace falta una sesión con permiso para dar de alta usuarios.",
  toRegister: "Crear un perfil",
  toLogin: "Ya tengo usuario",
  username: "Usuario",
  password: "Contraseña",
  fullName: "Nombre completo",
  email: "Correo",
  phone: "Teléfono, si aplica",
  farm: "Finca",
  chooseFarm: "Elige o escribe la finca",
  otherFarm: "Otra finca, si no está en la lista",
  submitLogin: "Entrar",
  submitRegister: "Crear perfil",
  signedIn: (userId: string, role: string) => `Sesión iniciada para ${userId}. Rol ${role}.`,
  profileCreated: (userId: string, email: string) => `Perfil creado: ${userId}. Correo ${email}.`,
  needsGovernance:
    "El alta no asigna rol ni contrato. Para operar o iniciar sesión hace falta un rol y un contrato vigentes en Gobernanza.",
  goHome: "Ir al inicio",
  goBack: "Volver a la última sección",
  loginIncomplete: "La respuesta de inicio de sesión no trae token ni finca",
} as const;
