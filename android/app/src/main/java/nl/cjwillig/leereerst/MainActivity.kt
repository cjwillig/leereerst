package nl.cjwillig.leereerst

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp

private const val ANSWERS_PER_REWARD = 3
private const val REWARD_MINUTES = 15

private data class WordProblem(
    val prompt: String,
    val answer: String
)

private val problemsByLevel = mapOf(
    "Eind groep 6" to listOf(
        WordProblem("Voor een schoolreis rijden 4 bussen. In elke bus zitten 36 kinderen. Hoeveel kinderen gaan er mee?", "144"),
        WordProblem("Een bakker bakt 96 broodjes. Hij legt ze met 8 broodjes op een schaal. Hoeveel schalen heeft hij nodig?", "12"),
        WordProblem("Een voorstelling begint om 13:40 en duurt 95 minuten. Hoe laat is de voorstelling afgelopen? (bijv. 15:15)", "15:15"),
        WordProblem("Mila koopt 3 schriften van €2,40 en betaalt met €10. Hoeveel wisselgeld krijgt ze in eurocenten?", "280")
    ),
    "Eind groep 7" to listOf(
        WordProblem("Een jas kost €80. In de uitverkoop krijg je €20 korting. Hoeveel procent korting is dat?", "25"),
        WordProblem("Een fietser rijdt 12 kilometer per uur. Hoeveel kilometer fietst hij in 2,5 uur?", "30"),
        WordProblem("Voor een recept is 3/4 liter melk nodig. Hoeveel milliliter is dat?", "750"),
        WordProblem("Een sportclub heeft 240 leden. Een kwart van de leden doet aan tennis. Hoeveel leden zijn dat?", "60")
    ),
    "Eind groep 8" to listOf(
        WordProblem("Een laptop kost €640. De prijs stijgt met 10%. Wat is de nieuwe prijs in euro's?", "704"),
        WordProblem("Op een kaart met schaal 1 : 50.000 is een route 7 cm lang. Hoeveel kilometer is de route in werkelijkheid?", "3,5"),
        WordProblem("Een tank is voor 3/5 gevuld met 45 liter water. Hoeveel liter past er in een volle tank?", "75"),
        WordProblem("Een trein vertrekt om 09:48. De reis duurt 1 uur en 37 minuten. Hoe laat komt de trein aan? (bijv. 11:25)", "11:25")
    )
)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            MaterialTheme(colorScheme = lightColorScheme()) {
                Surface(modifier = Modifier.fillMaxSize()) {
                    EarnTimeScreen()
                }
            }
        }
    }
}

@Composable
private fun EarnTimeScreen() {
    val levels = problemsByLevel.keys.toList()
    var selectedLevel by rememberSaveable { mutableStateOf("Eind groep 7") }
    val problems = problemsByLevel.getValue(selectedLevel)
    var currentProblem by remember(selectedLevel) { mutableStateOf(problems.random()) }
    var answer by rememberSaveable { mutableStateOf("") }
    var correctAnswers by rememberSaveable { mutableIntStateOf(0) }
    var feedback by rememberSaveable { mutableStateOf("") }
    var rewardEarned by rememberSaveable { mutableStateOf(false) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 20.dp, vertical = 28.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Text(
            text = "LEER EERST  •  PROEFAPP",
            style = MaterialTheme.typography.labelMedium,
            color = MaterialTheme.colorScheme.primary,
            fontWeight = FontWeight.Bold
        )
        Text(
            text = "Verdien je speeltijd",
            style = MaterialTheme.typography.headlineMedium,
            fontWeight = FontWeight.Bold
        )
        Text(
            text = "Deze gewone app kun je sluiten. Family Link blijft de schermtijd beheren.",
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )

        Text("Niveau", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.SemiBold)
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            levels.forEach { level ->
                FilterChip(
                    selected = selectedLevel == level,
                    onClick = {
                        selectedLevel = level
                        correctAnswers = 0
                        answer = ""
                        feedback = ""
                        rewardEarned = false
                    },
                    label = { Text(level.removePrefix("Eind ")) }
                )
            }
        }

        Card(
            shape = RoundedCornerShape(18.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant)
        ) {
            Column(
                modifier = Modifier.padding(20.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text("REDACTIESOM", style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold)
                    Text("$correctAnswers / $ANSWERS_PER_REWARD goed")
                }
                Text(currentProblem.prompt, style = MaterialTheme.typography.titleMedium)
            }
        }

        OutlinedTextField(
            value = answer,
            onValueChange = { answer = it },
            modifier = Modifier.fillMaxWidth(),
            label = { Text("Jouw antwoord") },
            singleLine = true,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Text)
        )

        Button(
            onClick = {
                if (normalize(answer) == normalize(currentProblem.answer)) {
                    correctAnswers += 1
                    feedback = "Goed gedaan!"
                    if (correctAnswers >= ANSWERS_PER_REWARD) {
                        rewardEarned = true
                    } else {
                        currentProblem = problems.random()
                    }
                    answer = ""
                } else {
                    feedback = "Dat antwoord klopt nog niet. Probeer het nog eens."
                }
            },
            modifier = Modifier.fillMaxWidth(),
            enabled = !rewardEarned && answer.isNotBlank()
        ) {
            Text("Controleer antwoord")
        }

        if (feedback.isNotBlank()) {
            Text(feedback, color = MaterialTheme.colorScheme.primary)
        }

        if (rewardEarned) {
            Card(
                shape = RoundedCornerShape(18.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.primaryContainer)
            ) {
                Column(
                    modifier = Modifier.padding(20.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Text("Goed gedaan!", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                    Text("$REWARD_MINUTES minuten speeltijd verdiend.")
                    Text(
                        "Ouder: voeg deze tijd handmatig toe in Family Link via Schermtijd → Bonus time.",
                        style = MaterialTheme.typography.bodySmall
                    )
                    Button(onClick = {
                        correctAnswers = 0
                        feedback = ""
                        answer = ""
                        rewardEarned = false
                        currentProblem = problems.random()
                    }) {
                        Text("Nog een ronde")
                    }
                }
            }
        } else {
            Text(
                text = "Tip voor ouders: stel deze app in als onbeperkte app in Family Link, zodat de quiz ook na de daglimiet bereikbaar blijft. De bonusminuten moet een ouder zelf toekennen.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }

        Spacer(modifier = Modifier.height(8.dp))
    }
}

private fun normalize(value: String): String =
    value.trim().lowercase().replace(',', '.').replace(Regex("\\s+"), " ")
