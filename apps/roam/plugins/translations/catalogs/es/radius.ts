// Spanish catalog for pi.radius.

import { formatNumber, formatTime, type MessagesOf, type Translation } from "@danik-51/a-pi-roam/v1";
import type { messages } from "@danik-51/a-pi-roam/v1/radius";

const MOMENT: Intl.DateTimeFormatOptions = { dateStyle: "medium", timeStyle: "short" };

export const catalog = {
	namespace: "pi.radius",
	locale: "es",
	messages: {
		plugin: "Radius",
		connectionTitle: "Conexión",
		radiusMachine: "Equipo de Radius",
		tickManage: "Gestionar",
		tickEdit: "Editar",
		signedOutHint:
			"Inicia sesión en Radius con este A-Pi para conectar equipos y usar el acceso remoto gratis. También puedes activar modelos y herramientas de pago.",
		signIn: "Iniciar sesión en Radius",
		signingIn: "Iniciando sesión en Radius…",
		signedInAs: "Sesión iniciada como",
		lastSignedInAs: "Última sesión iniciada como",
		sessionEnded: "Vuelve a iniciar sesión en Radius: tu inicio de sesión terminó.",
		otherAccount: "La cuenta de Radius cambió. Vuelve a iniciar sesión.",
		apiKey: "Inicia sesión con tu navegador o con un código; aquí no se puede usar una clave de API.",
		signInEnded: "Ese inicio de sesión ya se usó o terminó. Vuelve a iniciar sesión.",
		otherGateway: "Radius cambió para este A-Pi. Vuelve a iniciar sesión.",
		signOut: "Cerrar sesión en Radius",
		signOutTitle: "¿Cerrar la sesión de este A-Pi en Radius?",
		signOutHint:
			"Los modelos, las herramientas, los equipos y el acceso remoto de Radius dejan de funcionar hasta que vuelvas a iniciar sesión. Los proveedores de modelos con su propio inicio de sesión siguen funcionando.",
		signOutConfirm: "Cerrar sesión",
		turnOnRemote: "Activar el acceso remoto",
		remoteDeviceOpen: "En el otro dispositivo, abre este A-Pi en Radius e inicia sesión allí con Radius.",
		remoteAddressLabel: "Este A-Pi en Radius",
		remoteAddressQr: "Este A-Pi en Radius como código QR",
		profileLabel: "Radius",
		profileLinked: "Vinculado",
		profileAccount: "Ajustes de la cuenta",
		openSettings: "Abrir Global → Conexión con Radius",
		cancel: "Cancelar",
		userIn: (user: string, organization: string) => `${user} (${organization})`,
		details: "Detalles",
		copied: "Copiado",
		copy: "Copiar",
		copyCommand: "Copiar el comando",
		ownerOnly: "Solo un propietario de este A-Pi puede iniciar su sesión en Radius.",
		ownerOnlyMachines:
			"Solo un propietario de este A-Pi puede añadir equipos en Radius o cambiar cuáles de ellos se muestran en A-Pi.",
		notSignedIn:
			"Este A-Pi no ha iniciado sesión en Radius. Un propietario puede iniciarla en Global → Conexión con Radius.",
		accountFailed:
			"Tu cuenta de Radius no dejó entrar a este A-Pi. Vuelve a iniciar sesión en Radius en Global → Conexión con Radius.",
		unreachable: "No se puede acceder a Radius desde este equipo. Comprueba la red.",
		radiusFailed: "Radius no pudo hacerlo ahora. Los detalles indican qué respondió.",
		machines: "Tus equipos en Radius",
		syncSwitch: "Mostrar mis equipos de Radius en A-Pi",
		syncHint:
			"Cada equipo aparece en A-Pi automáticamente y desaparece cuando sale de Radius. Si eliminas uno en A-Pi, queda fuera hasta que vuelvas a añadirlo aquí.",
		modelsAndTools: "Modelos y herramientas",
		modelsSwitch: "Añadir los modelos de Radius an A-Pi",
		modelsHint: "Añade un proveedor de modelos que usa el inicio de sesión de este A-Pi en Radius.",
		ownerOnlyModels: "Solo un propietario de este A-Pi puede activar o desactivar los modelos de Radius.",
		modelsTitle: "Modelos",
		modelsSignedIn: "Sesión iniciada a través de Global → Conexión con Radius",
		modelsSignedOut: "Falta iniciar sesión en Global → Conexión con Radius",
		modelsSignIn:
			"Los modelos de Radius usan el inicio de sesión de este A-Pi: inicia sesión en Global → Conexión con Radius.",
		modelsOff: "Los modelos de Radius están desactivados para este A-Pi.",
		accountPolicyApplying:
			"Se está aplicando la política del dispositivo de la cuenta de Radius de este A-Pi. Vuelve a intentarlo en un momento.",
		modelsUnlisted: "Ahora mismo no se pueden listar los modelos de Radius.",
		toolsSwitch: "Añadir las herramientas de Radius an A-Pi",
		toolsHint:
			"Añade un servidor MCP llamado radius para que los agentes puedan usar las herramientas de Radius con este inicio de sesión.",
		integrationHint:
			"Desactivar un interruptor elimina el proveedor o el servidor correspondiente. Eliminarlo también desactiva su interruptor.",
		ownerOnlyTools: "Solo un propietario de este A-Pi puede cambiar si las herramientas de Radius están en A-Pi.",
		mcpSource: "la cuenta de Radius de este A-Pi",
		mcpSignedOut:
			"Este A-Pi no ha iniciado sesión en Radius. Un propietario puede iniciarla en Global → Conexión con Radius.",
		noMachines: "Aún no hay equipos en Radius.",
		listing: "Pidiendo tus equipos a Radius…",
		online: "En línea",
		offline: "Sin conexión",
		unknown: "Desconocido",
		lastSeen: (at: string) => `Visto por última vez el ${formatTime(at, MOMENT)}`,
		inPi: "En A-Pi",
		deletedByHand: "Eliminado en A-Pi",
		notInPi: "Aún no está en A-Pi",
		addBack: "Volver a añadirlo",
		addToPi: "Añadir an A-Pi",
		addMachine: "Añadir un equipo",
		addHint:
			"Ejecuta uno de estos comandos en el equipo que quieres añadir. Instala el agente de Radius (a-pi-env), que conecta el equipo con Radius. Después aparece aquí entre tus equipos, y en A-Pi automáticamente mientras el interruptor esté activado.",
		asking: "Pidiendo un código a Radius…",
		expires: (at: string) => `El código sirve una sola vez, hasta el ${formatTime(at, MOMENT)}.`,
		shell: "macOS y Linux",
		powershell: "Windows (PowerShell, experimental)",
		newCode: "Nuevo código",
		machine: "Equipo",
		machineId: "ID de Radius",
		copyMachineId: "Copiar el ID de Radius",
		removeNamed: (name: string) => `¿Quitar «${name}» de Radius?`,
		atRadius: "En Radius",
		gone: "Ya no aparece en Radius",
		ready: "Listo",
		unavailable: "No disponible",
		remove: "Quitar de Radius",
		removeTitle: "¿Quitar este equipo de Radius?",
		removeHint:
			"Radius olvida el equipo y desconecta su agente. Ningún A-Pi accede a él hasta que se vuelva a añadir. Si la sincronización de equipos está activada, A-Pi también lo quita aquí.",
		removeConfirm: "Quitar",
		removed: "Quitado de Radius.",
		notListed: "Este equipo ya no es uno de los tuyos en Radius.",
		isThisDevice: "Este equipo es este dispositivo. Está en A-Pi como Este dispositivo.",
		thisDevice: "Este dispositivo",
		deviceSwitch: "Añadir este dispositivo a Radius",
		deviceHint:
			"Instala el agente de Radius (a-pi-env) en este dispositivo para que sea uno de tus equipos en Radius y tus otros A-Pi accedan a él. Al desactivarlo, se quita de Radius.",
		deviceSignedOut:
			"Inicia sesión en Radius con este A-Pi en Global → Conexión con Radius para añadir este dispositivo a Radius.",
		deviceStopped: "No se está ejecutando",
		deviceByHand: "Instalado a mano",
		deviceVersion: (version: string) => `a-pi-env ${version}`,
		deviceOther: (gateway: string) =>
			`El agente de Radius de este dispositivo está conectado a otra cuenta de Radius o a otro Radius (${gateway}). Reemplázalo para usar la cuenta de este A-Pi.`,
		deviceOtherNamed: (name: string, gateway: string) =>
			`El agente de Radius de este dispositivo está conectado como «${name}» a otra cuenta de Radius o a otro Radius (${gateway}). Reemplázalo para usar la cuenta de este A-Pi.`,
		deviceReplace: "Reemplazarlo con la cuenta de este A-Pi",
		deviceReplaceTitle: "¿Reemplazar el agente de Radius de este dispositivo?",
		deviceReplaceHint:
			"A-Pi quita el agente conectado a la otra cuenta (también de Radius, donde puede) y añade este dispositivo con la cuenta de este A-Pi. Las sesiones que otros A-Pi tienen en este dispositivo se detienen.",
		deviceReplaceConfirm: "Reemplazar",
		deviceRemoveTitle: "¿Quitar este dispositivo de Radius?",
		deviceRemoveHint:
			"Su agente de Radius se instaló a mano. A-Pi quita este dispositivo de Radius y desinstala el agente. Las sesiones que otros A-Pi tienen en este dispositivo se detienen.",
		deviceRemoveConfirm: "Quitar",
		deviceRevoked:
			"Este dispositivo se quitó de Radius. Su agente, instalado a mano, se queda como está. Activa esto para volver a añadir el dispositivo, o desinstala el agente.",
		deviceUninstall: "Desinstalar el agente de este dispositivo",
		deviceFailed:
			"No se pudo usar el agente de Radius (a-pi-env) de este dispositivo. Los detalles indican qué falló.",
		deviceChanged:
			"El agente de Radius de este dispositivo ha cambiado mientras tanto. Revísalo de nuevo y después vuelve a intentarlo.",
		ownerOnlyDevice: "Solo un propietario de este A-Pi puede añadir este dispositivo a Radius o quitarlo de allí.",
		signedInAgain: "Este A-Pi ha vuelto a iniciar sesión en Radius mientras tanto. Vuelve a intentarlo.",
		notAgent: "Solo el agente de una sesión que trabaja en este equipo puede conectarse a él.",
		staleTarget: "Esta conexión con el equipo ya no es válida. Vuelve a pedir el equipo.",
		machineOffline:
			"El equipo no está conectado a Radius. Está apagado o en reposo, o su agente a-pi-env no se está ejecutando. Inícialo y vuelve a intentarlo.",
		machineRemoved: "El equipo se quitó de Radius. Vuelve a registrarlo o elimínalo en A-Pi.",
		connectFailed: "No se pudo conectar con el equipo a través de Radius. Los detalles indican qué falló.",
		remote: "Acceso remoto",
		remoteSwitch: "Acceso remoto",
		remoteHint:
			"Abre este A-Pi a través de Radius desde cualquier navegador. Las personas con quienes lo compartes también pueden conectarse.",
		statusLabel: "Estado",
		remoteOff: "Desactivado",
		remoteConnecting: "Conectando…",
		remoteOnline: "En línea",
		remoteOffline: "Sin conexión, reintentando",
		remoteOpen: "Abrir en Radius",
		ownerOnlyRemote: "Solo un propietario de este A-Pi puede activar o desactivar el acceso remoto.",
		remoteName: "Nombre",
		remoteNameHint: "Cómo llama Radius a este A-Pi. Déjalo vacío para usar el nombre de este dispositivo.",
		remoteNameSave: "Guardar",
		remoteNameLimit: (limit: number) => `Usa como máximo ${formatNumber(limit)} caracteres para el nombre.`,
		ownerOnlyName: "Solo un propietario de este A-Pi puede cambiar su nombre en Radius.",
		remoteFailed: "Radius rechazó este A-Pi. Los detalles indican qué respondió.",
		remoteNotEnabled:
			"Radius aún no ha activado el acceso remoto para esta cuenta. Pregunta a quien administra tu Radius. Mientras tanto, este A-Pi sigue intentándolo.",
		remoteTaken:
			"Otra copia de este A-Pi está en línea en Radius. Este A-Pi se conecta cuando la otra se desconecte.",
		remoteRateLimited: "Este A-Pi intentó contactar con Radius demasiadas veces. Lo vuelve a intentar en un minuto.",
		remoteLost: "Este A-Pi perdió la conexión con Radius. Lo vuelve a intentar.",
		remoteSignIn: "Radius",
		forwardsSignedOut:
			"Este A-Pi no ha iniciado sesión en Radius, así que no puede reenviar puertos. Un propietario puede iniciarla en Global → Conexión con Radius.",
		forwardsRemoteOff:
			"El acceso remoto está desactivado, así que no se pueden reenviar los puertos de este dispositivo. Un propietario lo activa en Global → Conexión con Radius.",
		noForward: "Este reenvío de puerto ya no existe.",
		tooManyForwards: (count: number) =>
			`Este dispositivo ya tiene ${formatNumber(count)} reenvíos de puerto. Cierra uno primero.`,
		ownPort: (port: number) => `El puerto ${port} pertenece a este A-Pi. Nunca se reenvía.`,
		forwardsFailed: "No se pudo acceder a los reenvíos de puerto del equipo. Los detalles indican qué falló.",
		machineNoForwards:
			"El agente de Radius (a-pi-env) de este equipo es demasiado antiguo para reenviar puertos. Actualízalo en el equipo.",
	} satisfies Partial<MessagesOf<typeof messages>>,
} satisfies Translation;
